from recommendation.data_processor import DataProcessor
from recommendation.hybrid import HybridRecommender
import os
import pandas as pd
import numpy as np
from dotenv import load_dotenv
import traceback

def analyze_data_connections():
    """Phân tích kết nối giữa các bảng dữ liệu"""
    print("\n" + "="*30 + " PHÂN TÍCH KẾT NỐI DỮ LIỆU " + "="*30)
    
    # Kiểm tra kết nối Booking -> Court -> SportCenter
    court_to_center_map = {}
    courts_data = list(processor.db.courts.find({}))
    
    for court in courts_data:
        if "sportCenterId" in court:
            court_to_center_map[str(court["_id"])] = str(court["sportCenterId"])
    
    # Kiểm tra booking có courtId không và courtId đó có trong mapping không
    bookings_with_court = 0
    bookings_with_sport_center = 0
    bookings_total = 0
    
    bookings = list(processor.db.bookings.find({"status": {"$in": ["completed", "paid", "commented"]}}))
    bookings_total = len(bookings)
    
    for booking in bookings:
        if isinstance(booking, dict) and "courtId" in booking:
            bookings_with_court += 1
            court_id = str(booking["courtId"])
            if court_id in court_to_center_map:
                bookings_with_sport_center += 1
    
    print(f"📊 KẾT NỐI BOOKING -> COURT -> SPORTCENTER:")
    print(f"   - Tổng số booking: {bookings_total}")
    print(f"   - Booking có courtId: {bookings_with_court}")
    print(f"   - Booking có sportCenterId (qua court): {bookings_with_sport_center}")
    print(f"   - Tỷ lệ kết nối: {bookings_with_sport_center/bookings_total*100:.2f}%" if bookings_total > 0 else "0%")
    
    # Kiểm tra kết nối Comment -> Booking -> SportCenter
    comments_total = 0
    comments_with_booking = 0
    comments_with_sport_center = 0
    
    comments = list(processor.db.comments.find({"status": "active"}))
    comments_total = len(comments)
    
    # Tạo mapping từ bookingId đến sportCenterId
    booking_to_court_map = {}
    for booking in bookings:
        if isinstance(booking, dict) and "_id" in booking and "courtId" in booking:
            booking_to_court_map[str(booking["_id"])] = str(booking["courtId"])
    
    for comment in comments:
        if isinstance(comment, dict) and "bookingId" in comment:
            comments_with_booking += 1
            booking_id = str(comment["bookingId"])
            if booking_id in booking_to_court_map:
                court_id = booking_to_court_map[booking_id]
                if court_id in court_to_center_map:
                    comments_with_sport_center += 1
    
    print(f"\n📊 KẾT NỐI COMMENT -> BOOKING -> COURT -> SPORTCENTER:")
    print(f"   - Tổng số comment: {comments_total}")
    print(f"   - Comment có bookingId: {comments_with_booking}")
    print(f"   - Comment có sportCenterId (qua booking và court): {comments_with_sport_center}")
    print(f"   - Tỷ lệ kết nối: {comments_with_sport_center/comments_total*100:.2f}%" if comments_total > 0 else "0%")
    
    # Kiểm tra trực tiếp trong dữ liệu đã xử lý
    print("\n📊 THÔNG TIN SPORTCENTERID TRONG DỮ LIỆU ĐÃ XỬ LÝ:")
    
    bookings_with_sportcenter = sum(1 for b in processor.booking_data if isinstance(b, dict) and "sportCenterId" in b and b["sportCenterId"])
    comments_with_sportcenter = sum(1 for c in processor.comment_data if isinstance(c, dict) and "sportCenterId" in c and c["sportCenterId"])
    
    print(f"   - Booking có sportCenterId: {bookings_with_sportcenter}/{len(processor.booking_data)}")
    print(f"   - Comment có sportCenterId: {comments_with_sportcenter}/{len(processor.comment_data)}")
    
    return {
        "booking_connections": {
            "total": bookings_total,
            "with_court": bookings_with_court,
            "with_sport_center": bookings_with_sport_center
        },
        "comment_connections": {
            "total": comments_total,
            "with_booking": comments_with_booking,
            "with_sport_center": comments_with_sport_center
        }
    }

def analyze_matrix_creation():
    """Phân tích chi tiết quá trình tạo ma trận tương tác"""
    print("\n" + "="*30 + " PHÂN TÍCH MA TRẬN TƯƠNG TÁC " + "="*30)
    
    # 1. Chuẩn bị dữ liệu cho LightFM
    user_map, item_map, interactions, sport_centers_data = processor.prepare_data_for_lightfm()
    
    # 2. Thống kê ma trận
    n_users, n_items = interactions.shape
    nonzero_count = np.count_nonzero(interactions)
    density = nonzero_count / (n_users * n_items) if n_users * n_items > 0 else 0
    
    print(f"📊 THÔNG TIN MA TRẬN TƯƠNG TÁC:")
    print(f"   - Kích thước: {interactions.shape}")
    print(f"   - Số người dùng (users): {n_users}")
    print(f"   - Số trung tâm thể thao (items): {n_items}")
    print(f"   - Số phần tử khác 0: {nonzero_count}")
    print(f"   - Mật độ: {density*100:.6f}%")
    
    # 3. Phân tích chi tiết về các tương tác theo người dùng
    user_interactions = {}
    for user_id, user_idx in user_map.items():
        row = interactions[user_idx]
        count = np.count_nonzero(row)
        if count > 0:
            user_interactions[user_id] = count
    
    # Sắp xếp và hiển thị top users
    sorted_users = sorted(user_interactions.items(), key=lambda x: x[1], reverse=True)
    
    print(f"\n📊 TOP NGƯỜI DÙNG CÓ NHIỀU TƯƠNG TÁC NHẤT:")
    for i, (user_id, count) in enumerate(sorted_users[:10]):
        print(f"   {i+1}. User {user_id}: {count} tương tác")
    
    # 4. Phân tích chi tiết về các tương tác theo trung tâm
    item_interactions = {}
    for item_id, item_idx in item_map.items():
        col = interactions[:, item_idx]
        count = np.count_nonzero(col)
        if count > 0:
            item_interactions[item_id] = count
    
    # Sắp xếp và hiển thị top items
    sorted_items = sorted(item_interactions.items(), key=lambda x: x[1], reverse=True)
    
    print(f"\n📊 TOP TRUNG TÂM THỂ THAO CÓ NHIỀU TƯƠNG TÁC NHẤT:")
    for i, (item_id, count) in enumerate(sorted_items[:10]):
        center_name = "Unknown"
        for sc in sport_centers_data:
            # SỬA LỖI: Kiểm tra cả "id" và "_id"
            sc_id = sc.get("id") or str(sc.get("_id", ""))
            if sc_id == item_id:
                center_name = sc.get("name", "Unknown")
                break
        print(f"   {i+1}. {center_name} (ID: {item_id}): {count} tương tác")
    
    # 5. Phân tích nguồn tương tác (booking vs comment)
    booking_interactions = 0
    comment_interactions = 0
    
    # Đếm tương tác từ booking
    for booking in processor.booking_data:
        if isinstance(booking, dict) and "customerId" in booking and "sportCenterId" in booking:
            customer_id = booking["customerId"]
            sport_center_id = booking["sportCenterId"]
            
            if customer_id in user_map and sport_center_id in item_map:
                booking_interactions += 1
    
    # Đếm tương tác từ comment
    for comment in processor.comment_data:
        if isinstance(comment, dict) and "customerId" in comment and "sportCenterId" in comment and "rating" in comment:
            customer_id = comment["customerId"]
            sport_center_id = comment["sportCenterId"]
            
            if customer_id in user_map and sport_center_id in item_map:
                comment_interactions += 1
    
    print(f"\n📊 NGUỒN TƯƠNG TÁC:")
    print(f"   - Từ booking: {booking_interactions}")
    print(f"   - Từ comment: {comment_interactions}")
    print(f"   - Tổng cộng: {booking_interactions + comment_interactions}")
    print(f"   - Thực tế trong ma trận: {nonzero_count}")
    
    if nonzero_count != (booking_interactions + comment_interactions):
        print(f"   ⚠️ CHÚ Ý: Có sự khác biệt giữa số tương tác dự kiến và thực tế!")
    
    return {
        "matrix": {
            "shape": interactions.shape,
            "nonzero": int(nonzero_count),
            "density": float(density)
        },
        "users": {
            "count": len(user_map),
            "with_interactions": len(user_interactions)
        },
        "items": {
            "count": len(item_map),
            "with_interactions": len(item_interactions)
        },
        "interactions_source": {
            "from_bookings": booking_interactions,
            "from_comments": comment_interactions,
            "total_expected": booking_interactions + comment_interactions,
            "total_actual": int(nonzero_count)
        }
    }

def analyze_data_quality():
    """Phân tích chất lượng dữ liệu"""
    print("\n" + "="*30 + " PHÂN TÍCH CHẤT LƯỢNG DỮ LIỆU " + "="*30)
    
    # 1. Phân tích booking
    booking_types = {}
    booking_status = {}
    booking_with_all_fields = 0
    
    for booking in processor.booking_data:
        # Đếm kiểu dữ liệu
        booking_type = type(booking).__name__
        booking_types[booking_type] = booking_types.get(booking_type, 0) + 1
        
        if isinstance(booking, dict):
            # Đếm trạng thái
            status = booking.get("status", "unknown")
            booking_status[status] = booking_status.get(status, 0) + 1
            
            # Kiểm tra đầy đủ trường
            if all(field in booking for field in ["_id", "customerId", "courtId", "sportCenterId", "status"]):
                booking_with_all_fields += 1
    
    print(f"📊 PHÂN TÍCH BOOKING:")
    print(f"   - Tổng số: {len(processor.booking_data)}")
    print(f"   - Kiểu dữ liệu: {booking_types}")
    print(f"   - Trạng thái: {booking_status}")
    print(f"   - Booking có đầy đủ trường thông tin: {booking_with_all_fields}/{len(processor.booking_data)}")
    
    # 2. Phân tích comment
    comment_types = {}
    comment_with_rating = 0
    comment_with_all_fields = 0
    rating_distribution = {}
    
    for comment in processor.comment_data:
        # Đếm kiểu dữ liệu
        comment_type = type(comment).__name__
        comment_types[comment_type] = comment_types.get(comment_type, 0) + 1
        
        if isinstance(comment, dict):
            # Đếm comment có rating
            if "rating" in comment and comment["rating"]:
                comment_with_rating += 1
                rating = comment["rating"]
                rating_distribution[rating] = rating_distribution.get(rating, 0) + 1
            
            # Kiểm tra đầy đủ trường
            if all(field in comment for field in ["_id", "customerId", "bookingId", "sportCenterId", "rating"]):
                comment_with_all_fields += 1
    
    print(f"\n📊 PHÂN TÍCH COMMENT:")
    print(f"   - Tổng số: {len(processor.comment_data)}")
    print(f"   - Kiểu dữ liệu: {comment_types}")
    print(f"   - Comment có rating: {comment_with_rating}/{len(processor.comment_data)}")
    print(f"   - Phân bố rating: {rating_distribution}")
    print(f"   - Comment có đầy đủ trường thông tin: {comment_with_all_fields}/{len(processor.comment_data)}")
    
    # 3. Phân tích trung tâm thể thao
    center_types = {}
    center_with_name = 0
    center_with_address = 0
    center_with_all_fields = 0
    
    for center in processor.sport_center_data:
        # Đếm kiểu dữ liệu
        center_type = type(center).__name__
        center_types[center_type] = center_types.get(center_type, 0) + 1
        
        if isinstance(center, dict):
            # Đếm center có tên
            if "name" in center and center["name"]:
                center_with_name += 1
            
            # Đếm center có địa chỉ
            if "address" in center and center["address"]:
                center_with_address += 1
            
            # Kiểm tra đầy đủ trường
            if all(field in center for field in ["_id", "name", "address"]):
                center_with_all_fields += 1
    
    print(f"\n📊 PHÂN TÍCH TRUNG TÂM THỂ THAO:")
    print(f"   - Tổng số: {len(processor.sport_center_data)}")
    print(f"   - Kiểu dữ liệu: {center_types}")
    print(f"   - Center có tên: {center_with_name}/{len(processor.sport_center_data)}")
    print(f"   - Center có địa chỉ: {center_with_address}/{len(processor.sport_center_data)}")
    print(f"   - Center có đầy đủ thông tin: {center_with_all_fields}/{len(processor.sport_center_data)}")
    
    return {
        "booking_quality": {
            "total": len(processor.booking_data),
            "types": booking_types,
            "status": booking_status,
            "complete": booking_with_all_fields
        },
        "comment_quality": {
            "total": len(processor.comment_data),
            "types": comment_types,
            "with_rating": comment_with_rating,
            "rating_distribution": rating_distribution,
            "complete": comment_with_all_fields
        },
        "sport_center_quality": {
            "total": len(processor.sport_center_data),
            "types": center_types,
            "with_name": center_with_name,
            "with_address": center_with_address,
            "complete": center_with_all_fields
        }
    }

def calculate_sport_center_ratings():
    """Tính toán rating và số lượng review cho từng sân"""
    print("\n" + "="*30 + " TÍNH TOÁN RATING VÀ REVIEWS " + "="*30)
    
    sport_center_stats = {}
    
    # Lấy tất cả comments có rating
    for comment in processor.comment_data:
        if isinstance(comment, dict) and "sportCenterId" in comment and "rating" in comment:
            sport_center_id = comment["sportCenterId"]
            rating = comment.get("rating", 0)
            
            if sport_center_id not in sport_center_stats:
                sport_center_stats[sport_center_id] = {
                    "ratings": [],
                    "review_count": 0
                }
            
            if rating > 0:
                sport_center_stats[sport_center_id]["ratings"].append(rating)
                sport_center_stats[sport_center_id]["review_count"] += 1
    
    # Tính average rating cho từng sân
    for sport_center_id, stats in sport_center_stats.items():
        if stats["ratings"]:
            stats["average_rating"] = sum(stats["ratings"]) / len(stats["ratings"])
        else:
            stats["average_rating"] = 0
    
    print(f"📊 THỐNG KÊ RATING CÁC SÂN:")
    sorted_centers = sorted(sport_center_stats.items(), 
                           key=lambda x: (x[1]["average_rating"], x[1]["review_count"]), 
                           reverse=True)
    
    for i, (center_id, stats) in enumerate(sorted_centers[:10]):
        center_name = "Unknown"
        for sc in processor.sport_center_data:
            # SỬA LỖI: Kiểm tra cả "id" và "_id"
            sc_id = sc.get("id") or str(sc.get("_id", ""))
            if sc_id == center_id:
                center_name = sc.get("name", "Unknown")
                break
        
        print(f"   {i+1}. {center_name[:30]:30} | Avg: {stats['average_rating']:.2f} | Reviews: {stats['review_count']}")
    
    return sport_center_stats

def calculate_location_similarity(addr1, addr2):
    """Tính độ tương tự địa lý dựa trên địa chỉ"""
    if not addr1 or not addr2:
        return 0.0
    
    # Lấy thông tin địa chỉ
    province1 = addr1.get("province", "").lower()
    district1 = addr1.get("district", "").lower()
    ward1 = addr1.get("ward", "").lower()
    
    province2 = addr2.get("province", "").lower()
    district2 = addr2.get("district", "").lower()
    ward2 = addr2.get("ward", "").lower()
    
    # Tính điểm tương tự
    similarity = 0.0
    
    # Cùng tỉnh/thành phố: 0.4 điểm
    if province1 == province2 and province1:
        similarity += 0.4
        
        # Cùng quận/huyện: thêm 0.4 điểm
        if district1 == district2 and district1:
            similarity += 0.4
            
            # Cùng phường/xã: thêm 0.2 điểm
            if ward1 == ward2 and ward1:
                similarity += 0.2
    
    return similarity

def test_recommendations():
    """Kiểm tra chi tiết điểm số đề xuất cho khách hàng cụ thể với cải tiến"""
    print("\n" + "="*30 + " PHÂN TÍCH CHI TIẾT ĐIỂM SỐ CẢI TIẾN " + "="*30)

    TARGET_USER_ID = "685fd55992323fa1a9574ef2"
    TARGET_SPORT_CENTER_ID = "683f1143a81674c74030ad73"  # Sân thể thao ABC Updated
    
    # Tính rating và review stats trước
    rating_stats = calculate_sport_center_ratings()
    
    recommender = HybridRecommender()
    
    print("🏋️ Đang huấn luyện mô hình...")
    success = recommender.train()
    print(f"✅ Huấn luyện {'thành công' if success else 'thất bại'}")
    if not success:
        print("❌ Không thể phân tích đề xuất do mô hình huấn luyện thất bại")
        return

    if not hasattr(recommender, 'user_map') or not hasattr(recommender, 'item_map'):
        print("❌ Không tìm thấy user_map hoặc item_map trong recommender")
        return

    if TARGET_USER_ID not in recommender.user_map:
        print(f"❌ Không tìm thấy user ID '{TARGET_USER_ID}' trong dữ liệu huấn luyện")
        print(f"📊 Danh sách một số user ID có sẵn: {list(recommender.user_map.keys())[:5]}")
        return

    # Debug thông tin cơ bản
    user_idx = recommender.user_map[TARGET_USER_ID]
    target_item_idx = recommender.item_map.get(TARGET_SPORT_CENTER_ID)
    
    print(f"👤 User ID: {TARGET_USER_ID} (index: {user_idx})")
    print(f"🏟️ Target Sport Center ID: {TARGET_SPORT_CENTER_ID} (index: {target_item_idx})")
    print(f"📊 Alpha (CF weight): {recommender.alpha}")
    print(f"📊 Beta (CB weight): {1 - recommender.alpha}")

    # **PHÂN TÍCH CHI TIẾT TƯƠNG TÁC GỐC**
    print(f"\n" + "="*70 + " PHÂN TÍCH TƯƠNG TÁC GỐC " + "="*70)
    
    # Lấy điểm tương tác gốc từ ma trận
    from scipy.sparse import spmatrix
    if isinstance(recommender.interaction_matrix, spmatrix):
        user_row = recommender.interaction_matrix[user_idx].toarray()[0]
    else:
        user_row = recommender.interaction_matrix[user_idx]

    # Phân tích tương tác gốc của target sport center
    if target_item_idx is not None:
        original_interaction = user_row[target_item_idx]
        print(f"🎯 TƯƠNG TÁC GỐC cho sân ABC:")
        print(f"   - Điểm từ ma trận interaction_matrix[{user_idx}][{target_item_idx}] = {original_interaction}")
        
        # Tìm nguồn gốc tương tác này
        print(f"\n🔍 NGUỒN GỐC TƯƠNG TÁC:")
        
        # Kiểm tra từ bookings
        bookings_for_target = []
        total_booking_score = 0
        for booking in recommender.data_processor.booking_data:
            if (isinstance(booking, dict) and 
                booking.get("customerId") == TARGET_USER_ID and 
                booking.get("sportCenterId") == TARGET_SPORT_CENTER_ID):
                bookings_for_target.append(booking)
                total_booking_score += 1  # Mỗi booking = 1 điểm
        
        print(f"   - Số booking từ user này cho sân này: {len(bookings_for_target)}")
        print(f"   - Điểm từ bookings: {total_booking_score}")
        if bookings_for_target:
            print(f"   - Chi tiết bookings:")
            for i, booking in enumerate(bookings_for_target[:3]):
                status = booking.get("status", "unknown")
                booking_id = booking.get("_id", "unknown")
                print(f"     {i+1}. Booking ID: {booking_id}, Status: {status}")
        
        # Kiểm tra từ comments
        comments_for_target = []
        total_rating_score = 0
        for comment in recommender.data_processor.comment_data:
            if (isinstance(comment, dict) and 
                comment.get("customerId") == TARGET_USER_ID and 
                comment.get("sportCenterId") == TARGET_SPORT_CENTER_ID):
                comments_for_target.append(comment)
                rating = comment.get("rating", 0)
                total_rating_score += rating
        
        print(f"   - Số comment từ user này cho sân này: {len(comments_for_target)}")
        print(f"   - Điểm từ ratings: {total_rating_score}")
        if comments_for_target:
            print(f"   - Chi tiết comments:")
            for i, comment in enumerate(comments_for_target):
                rating = comment.get("rating", "no rating")
                comment_id = comment.get("_id", "unknown")
                print(f"     {i+1}. Comment ID: {comment_id}, Rating: {rating}")
        
        print(f"\n💡 KẾT LUẬN TƯƠNG TÁC GỐC:")
        expected_total = total_booking_score + total_rating_score
        print(f"   - Booking Score: {total_booking_score}")
        print(f"   - Rating Score: {total_rating_score}")
        print(f"   - Tổng dự kiến: {expected_total}")
        print(f"   - Thực tế trong ma trận: {original_interaction}")
        if expected_total != original_interaction:
            print(f"   ⚠️ Có khác biệt! Cần kiểm tra logic tính toán.")

    # **PHÂN TÍCH CHI TIẾT CF SCORING**
    print(f"\n" + "="*70 + " PHÂN TÍCH CF SCORING CHI TIẾT " + "="*70)
    
    all_item_ids = list(recommender.item_map.keys())
    n_recommendations = len(all_item_ids)
    
    # Lấy CF recommendations
    if hasattr(recommender, 'interaction_matrix'):
        from scipy.sparse import csr_matrix
        if not isinstance(recommender.interaction_matrix, type(csr_matrix((1,1)))):
            interaction_matrix_csr = csr_matrix(recommender.interaction_matrix)
        else:
            interaction_matrix_csr = recommender.interaction_matrix
        
        print(f"🤖 GỌI CF MODEL PREDICT:")
        print(f"   - User ID: {TARGET_USER_ID}")
        print(f"   - Số lượng items để dự đoán: {n_recommendations}")
        print(f"   - Ma trận interaction shape: {interaction_matrix_csr.shape}")
        
        cf_recommendations = recommender.cf_model.predict(
            TARGET_USER_ID, 
            recommender.user_map, 
            recommender.item_map, 
            n_recommendations=n_recommendations,
            interaction_matrix=interaction_matrix_csr
        )
        
        # Tìm điểm CF cho target sport center
        target_cf_score_raw = 0
        for item_id, score in cf_recommendations:
            if item_id == TARGET_SPORT_CENTER_ID:
                target_cf_score_raw = score
                break
        
        # **SỬA LỖI: XỬ LÝ CF SCORE CHO SÂN ĐÃ TƯƠNG TÁC**
        if target_item_idx is not None and original_interaction > 0:
            # Nếu sân đã có tương tác, luôn dùng điểm tương tác gốc
            target_cf_score = original_interaction
            print(f"✅ Sân ABC đã có tương tác → sử dụng điểm gốc: {target_cf_score}")
            print(f"   - CF model prediction: {target_cf_score_raw} (bỏ qua)")
        else:
            # Nếu sân chưa có tương tác, dùng CF model prediction
            if np.isinf(target_cf_score_raw) or np.isnan(target_cf_score_raw) or target_cf_score_raw < -1e10:
                target_cf_score = 0
                print(f"⚠️ CF model trả về giá trị bất thường: {target_cf_score_raw}")
                print(f"   - Sử dụng điểm mặc định: {target_cf_score}")
            else:
                target_cf_score = target_cf_score_raw
                print(f"✅ Sử dụng CF model prediction: {target_cf_score}")
        
        print(f"\n🎯 CF SCORE CHO SÂN ABC:")
        print(f"   - Điểm CF từ ALS model: {target_cf_score_raw}")
        print(f"   - Điểm tương tác gốc: {original_interaction if target_item_idx is not None else 0}")
        print(f"   - CF Score cuối cùng: {target_cf_score}")
        
        # **GIẢI THÍCH CF SCORES**
        print(f"\n🔍 CÁCH HOẠT ĐỘNG CF:")
        print(f"   1. ALS model dự đoán điểm cho items chưa tương tác")
        print(f"   2. Items đã tương tác giữ nguyên điểm gốc từ ma trận")
        print(f"   3. Sân ABC đã có tương tác → dùng điểm gốc = {target_cf_score}")
        
        # **HIỂN THỊ CF BẢNG BAO GỒM CẢ SÂN ĐÃ TƯƠNG TÁC**
        print(f"\n🔍 TOP 10 ĐIỂM CF (BAO GỒM SÂN ĐÃ TƯƠNG TÁC):")
        
        # Tạo danh sách đầy đủ gồm cả CF predictions và interactions
        all_cf_scores = []
        
        # Thêm CF predictions (cho items chưa tương tác)
        for item_id, score in cf_recommendations:
            if not np.isinf(score) and not np.isnan(score) and score > -1e10:
                all_cf_scores.append((item_id, score, "CF_prediction"))
        
        # Thêm interaction scores (cho items đã tương tác)
        for item_id, item_idx in recommender.item_map.items():
            interaction_score = user_row[item_idx]
            if interaction_score > 0:
                all_cf_scores.append((item_id, interaction_score, "interaction"))
        
        # Sắp xếp và hiển thị
        sorted_all_cf = sorted(all_cf_scores, key=lambda x: x[1], reverse=True)
        for i, (item_id, score, score_type) in enumerate(sorted_all_cf[:10]):
            item_name = "Unknown"
            for sc in recommender.sport_centers_data:
                # SỬA LỖI: Kiểm tra cả "id" và "_id"
                sc_id = sc.get("id") or str(sc.get("_id", ""))
                if sc_id == item_id:
                    item_name = sc.get("name", "Unknown")
                    break
            
            # Hiển thị rating và review count
            rating_info = ""
            if item_id in rating_stats:
                avg_rating = rating_stats[item_id]["average_rating"]
                review_count = rating_stats[item_id]["review_count"]
                rating_info = f"(⭐{avg_rating:.1f}, {review_count} reviews)"
            
            target_mark = "🎯" if item_id == TARGET_SPORT_CENTER_ID else ""
            print(f"   {i+1:2d}. {item_name[:25]:25} | {score:8.2f} | {score_type:12} | {rating_info} {target_mark}")
    else:
        cf_recommendations = []
        target_cf_score = 0

    # **PHÂN TÍCH CHI TIẾT CB SCORING**
    print(f"\n" + "="*70 + " PHÂN TÍCH CB SCORING CHI TIẾT " + "="*70)
    
    # Lấy CB recommendations
    cf_item_ids = [item_id for item_id, score, _ in sorted_all_cf[:3]]
    
    print(f"🎯 CÁCH HOẠT ĐỘNG CB:")
    print(f"   1. Lấy top 3 sân có CF score cao: {[item_id[:8]+'...' for item_id in cf_item_ids]}")
    print(f"   2. Tìm các sân tương tự với 3 sân này dựa trên TF-IDF")
    print(f"   3. Vấn đề: Sân ABC nằm trong top 3 → so sánh với chính nó → score = 0")
    
    if cf_item_ids:
        cb_recommendations = recommender.cb_model.get_similar_items(
            cf_item_ids,
            n_recommendations=n_recommendations
        )
        
        # Tìm điểm CB cho target sport center
        target_cb_score = 0
        for item_id, score in cb_recommendations:
            if item_id == TARGET_SPORT_CENTER_ID:
                target_cb_score = score
                break
        
        print(f"\n🎯 CB SCORE CHO SÂN ABC:")
        print(f"   - Điểm CB từ model: {target_cb_score}")
        print(f"   - Lý do = 0: Sân ABC đang so sánh với chính nó")
        
        # **DEMO CB CẢI TIẾN: TÍNH THỦ CÔNG**
        print(f"\n🔍 DEMO CB CẢI TIẾN - TÍNH THỦ CÔNG:")
        
        # Lấy thông tin sân ABC
        target_center_info = None
        for sc in recommender.sport_centers_data:
            sc_id = sc.get("id") or str(sc.get("_id", ""))
            if sc_id == TARGET_SPORT_CENTER_ID:
                target_center_info = sc
                break
        
        if target_center_info:
            target_address = target_center_info.get('address', {})
            target_rating_info = rating_stats.get(TARGET_SPORT_CENTER_ID, {})
            
            print(f"   SÂN ABC (target):")
            print(f"   - Địa chỉ: {target_address}")
            print(f"   - Rating: {target_rating_info.get('average_rating', 0):.1f} sao ({target_rating_info.get('review_count', 0)} reviews)")
            
            print(f"\n   SO SÁNH VỚI CÁC SÂN KHÁC:")
            total_cb_similarity = 0
            comparison_count = 0
            
            # So sánh với top 5 sân khác (bỏ qua sân ABC)
            other_items = [item_id for item_id, _, _ in sorted_all_cf if item_id != TARGET_SPORT_CENTER_ID][:5]
            
            for i, compare_item_id in enumerate(other_items):
                compare_center_info = None
                for sc in recommender.sport_centers_data:
                    sc_id = sc.get("id") or str(sc.get("_id", ""))
                    if sc_id == compare_item_id:
                        compare_center_info = sc
                        break
                
                if compare_center_info:
                    compare_address = compare_center_info.get('address', {})
                    compare_rating_info = rating_stats.get(compare_item_id, {})
                    
                    # Tính location similarity
                    location_sim = calculate_location_similarity(target_address, compare_address)
                    
                    # Tính rating similarity (giả sử)
                    target_rating = target_rating_info.get('average_rating', 0)
                    compare_rating = compare_rating_info.get('average_rating', 0)
                    if target_rating > 0 and compare_rating > 0:
                        rating_diff = abs(target_rating - compare_rating) / 5.0
                        rating_sim = 1 - rating_diff
                    else:
                        rating_sim = 0
                    
                    # CB cải tiến = 50% location + 50% TF-IDF (TF-IDF giả sử = 0.2)
                    tfidf_sim = 0.2  # Giả sử từ TF-IDF
                    cb_improved = 0.5 * location_sim + 0.5 * tfidf_sim
                    
                    total_cb_similarity += cb_improved
                    comparison_count += 1
                    
                    print(f"   {i+1}. Vs {compare_center_info.get('name', 'Unknown')[:25]:25}:")
                    print(f"      - Địa chỉ: {compare_address}")
                    print(f"      - Rating: {compare_rating:.1f} sao ({compare_rating_info.get('review_count', 0)} reviews)")
                    print(f"      - Location similarity: {location_sim:.3f}")
                    print(f"      - Rating similarity: {rating_sim:.3f}")
                    print(f"      - TF-IDF similarity: {tfidf_sim:.3f} (giả sử)")
                    print(f"      - CB cải tiến: 0.5×{location_sim:.3f} + 0.5×{tfidf_sim:.3f} = {cb_improved:.3f}")
                    print()
            
            if comparison_count > 0:
                avg_cb_improved = total_cb_similarity / comparison_count
                print(f"   💡 CB SCORE CẢI TIẾN CHO SÂN ABC:")
                print(f"      - CB hiện tại: {target_cb_score:.3f}")
                print(f"      - CB cải tiến: {avg_cb_improved:.3f} (trung bình từ {comparison_count} so sánh)")
                print(f"      - Cải thiện: +{avg_cb_improved - target_cb_score:.3f}")
                
                # Cập nhật target_cb_score để demo
                target_cb_score_improved = avg_cb_improved
            else:
                target_cb_score_improved = target_cb_score
        
        print(f"\n🔍 TOP 5 ĐIỂM CB CAO NHẤT (HIỆN TẠI):")
        sorted_cb = sorted(cb_recommendations, key=lambda x: x[1], reverse=True)
        for i, (item_id, score) in enumerate(sorted_cb[:5]):
            item_name = "Unknown"
            for sc in recommender.sport_centers_data:
                sc_id = sc.get("id") or str(sc.get("_id", ""))
                if sc_id == item_id:
                    item_name = sc.get("name", "Unknown")
                    break
            
            rating_info = ""
            if item_id in rating_stats:
                avg_rating = rating_stats[item_id]["average_rating"]
                review_count = rating_stats[item_id]["review_count"]
                rating_info = f"(⭐{avg_rating:.1f}, {review_count} reviews)"
            
            target_mark = "🎯" if item_id == TARGET_SPORT_CENTER_ID else ""
            print(f"   {i+1}. {item_name[:25]:25} | {score:8.4f} | {rating_info} {target_mark}")
    else:
        cb_recommendations = []
        target_cb_score = 0
        target_cb_score_improved = 0

    # **PHÂN TÍCH RATING BOOST CHI TIẾT**
    print(f"\n" + "="*70 + " PHÂN TÍCH RATING BOOST CHI TIẾT " + "="*70)
    
    if TARGET_SPORT_CENTER_ID in rating_stats:
        abc_rating_data = rating_stats[TARGET_SPORT_CENTER_ID]
        avg_rating = abc_rating_data["average_rating"]
        review_count = abc_rating_data["review_count"]
        
        print(f"🎯 RATING BOOST CHO SÂN ABC:")
        print(f"   - Avg Rating: {avg_rating:.1f}/5 sao")
        print(f"   - Review Count: {review_count} đánh giá")
        
        # Tính theo công thức mới
        print(f"\n🔍 CÔNG THỨC RATING BOOST:")
        print(f"   Rating_Boost = 0.4 × (rating/5) + 0.6 × (log(1+reviews)/log(1001))")
        
        rating_part = 0.4 * (avg_rating / 5.0)
        review_part = 0.6 * (np.log1p(review_count) / np.log1p(1000))
        rating_boost = rating_part + review_part
        
        print(f"\n🔢 TÍNH TOÁN CHI TIẾT:")
        print(f"   - Rating part: 0.4 × ({avg_rating}/5) = 0.4 × {avg_rating/5:.3f} = {rating_part:.3f}")
        print(f"   - Review part: 0.6 × (log(1+{review_count})/log(1001))")
        print(f"                = 0.6 × (log({1+review_count})/log(1001))")
        print(f"                = 0.6 × ({np.log1p(review_count):.3f}/{np.log1p(1000):.3f})")
        print(f"                = 0.6 × {np.log1p(review_count)/np.log1p(1000):.3f} = {review_part:.3f}")
        print(f"   - Final Rating Boost: {rating_part:.3f} + {review_part:.3f} = {rating_boost:.3f}")
        
        print(f"\n📊 SO SÁNH VỚI CÁC CÔNG THỨC KHÁC:")
        print(f"   - Chỉ rating: {avg_rating/5:.3f}")
        print(f"   - Chỉ review: {review_part/.6:.3f}")
        print(f"   - Hybrid (40%-60%): {rating_boost:.3f}")
    else:
        rating_boost = 0
        print(f"❌ Không có dữ liệu rating cho sân ABC")

    # **TÍNH FINAL SCORE CHI TIẾT**
    print(f"\n" + "="*70 + " TÍNH FINAL SCORE CHI TIẾT " + "="*70)
    
    # Chuẩn bị dữ liệu
    max_cf = max([target_cf_score, 6.0])  # Giả sử max CF trong dataset
    
    print(f"🔧 NORMALIZE ĐIỂM SỐ:")
    print(f"   - Max CF trong dataset: {max_cf}")
    print(f"   - CB đã ở dạng 0-1")
    print(f"   - Rating Boost đã ở dạng 0-1")
    
    # CF Normalize
    cf_normalized = target_cf_score / max_cf if max_cf > 0 else 0
    
    # CB Normalize (giả sử dùng CB cải tiến)
    cb_normalized = target_cb_score_improved if 'target_cb_score_improved' in locals() else target_cb_score
    
    # Rating Normalize
    rating_normalized = rating_boost
    
    print(f"\n🎯 ĐIỂM SỐ CHO SÂN ABC:")
    print(f"   1. CF Score: {target_cf_score:.1f} → Normalized: {target_cf_score:.1f}/{max_cf} = {cf_normalized:.3f}")
    print(f"   2. CB Score: {target_cb_score:.4f} → Normalized: {cb_normalized:.3f}")
    print(f"   3. Rating Boost: {rating_boost:.3f} → Normalized: {rating_normalized:.3f}")
    
    # Tính hybrid score
    print(f"\n🔢 TÍNH HYBRID SCORE:")
    print(f"   Hybrid = 0.5×CF + 0.3×CB + 0.2×Rating")
    print(f"          = 0.5×{cf_normalized:.3f} + 0.3×{cb_normalized:.3f} + 0.2×{rating_normalized:.3f}")
    
    hybrid_score = (
        0.5 * cf_normalized + 
        0.3 * cb_normalized + 
        0.2 * rating_normalized
    )
    
    print(f"          = {0.5 * cf_normalized:.3f} + {0.3 * cb_normalized:.3f} + {0.2 * rating_normalized:.3f}")
    print(f"          = {hybrid_score:.3f}")
    
    # Scale to 1-5
    final_score = min(5.0, max(0.5, hybrid_score * 5.0))
    print(f"\n🏆 FINAL SCORE:")
    print(f"   Scale to 1-5: {hybrid_score:.3f} × 5 = {hybrid_score * 5:.3f}")
    print(f"   Giới hạn [0.5, 5.0]: {final_score:.2f}")
    
    print(f"\n📊 TÓM TẮT ĐIỂM SÂN ABC:")
    print(f"   ├─ CF Score:      {target_cf_score:8.2f} → {cf_normalized:6.3f} (50%)")
    print(f"   ├─ CB Score:      {target_cb_score:8.4f} → {cb_normalized:6.3f} (30%)")
    print(f"   ├─ Rating Boost:  {rating_boost:8.3f} → {rating_normalized:6.3f} (20%)")
    print(f"   ├─ Hybrid Score:  {hybrid_score:8.3f}")
    print(f"   └─ Final Score:   {final_score:8.2f}/5")
    
    print(f"\n💡 NHẬN XÉT:")
    print(f"   - CF Score cao ({target_cf_score}) do có nhiều tương tác")
    print(f"   - CB Score thấp ({target_cb_score:.4f}) do so sánh với chính nó")
    print(f"   - Rating Boost trung bình ({rating_boost:.3f}) do rating {avg_rating:.1f}/5")
    print(f"   - Final Score chủ yếu từ CF (50% trọng số)")
    
    print(f"\n🚀 ĐỀ XUẤT CẢI TIẾN:")
    print(f"   1. Sửa CB: So sánh với tất cả sân khác, không bao gồm chính nó")
    print(f"   2. Thêm location similarity vào CB")
    print(f"   3. Điều chỉnh trọng số nếu cần: CF-CB-Rating")

def test_all_recommendations():
    """Tính điểm chi tiết cho TẤT CẢ các sân của customer cụ thể"""
    print("\n" + "="*30 + " TÍNH ĐIỂM CHO TẤT CẢ CÁC SÂN " + "="*30)

    TARGET_USER_ID = "685fd55992323fa1a9574ef2"
    
    # Tính rating và review stats trước
    rating_stats = calculate_sport_center_ratings()
    
    recommender = HybridRecommender()
    
    print("🏋️ Đang huấn luyện mô hình...")
    success = recommender.train()
    print(f"✅ Huấn luyện {'thành công' if success else 'thất bại'}")
    if not success:
        print("❌ Không thể phân tích đề xuất do mô hình huấn luyện thất bại")
        return

    if not hasattr(recommender, 'user_map') or not hasattr(recommender, 'item_map'):
        print("❌ Không tìm thấy user_map hoặc item_map trong recommender")
        return

    if TARGET_USER_ID not in recommender.user_map:
        print(f"❌ Không tìm thấy user ID '{TARGET_USER_ID}' trong dữ liệu huấn luyện")
        return

    # Debug thông tin cơ bản
    user_idx = recommender.user_map[TARGET_USER_ID]
    print(f"👤 User ID: {TARGET_USER_ID} (index: {user_idx})")
    print(f"📊 Alpha (CF weight): {recommender.alpha}")
    print(f"📊 Beta (CB weight): {1 - recommender.alpha}")

    # **LẤY ĐIỂM CF CHO TẤT CẢ CÁC SÂN**
    print(f"\n" + "="*70 + " TÍNH CF SCORES CHO TẤT CẢ SÂN " + "="*70)
    
    all_item_ids = list(recommender.item_map.keys())
    n_recommendations = len(all_item_ids)
    
    # Lấy điểm tương tác gốc từ ma trận
    from scipy.sparse import spmatrix, csr_matrix
    if isinstance(recommender.interaction_matrix, spmatrix):
        user_row = recommender.interaction_matrix[user_idx].toarray()[0]
    else:
        user_row = recommender.interaction_matrix[user_idx]

    # Lấy CF recommendations từ model
    if not isinstance(recommender.interaction_matrix, type(csr_matrix((1,1)))):
        interaction_matrix_csr = csr_matrix(recommender.interaction_matrix)
    else:
        interaction_matrix_csr = recommender.interaction_matrix
    
    cf_recommendations = recommender.cf_model.predict(
        TARGET_USER_ID, 
        recommender.user_map, 
        recommender.item_map, 
        n_recommendations=n_recommendations,
        interaction_matrix=interaction_matrix_csr
    )
    
    # Tạo dictionary CF scores từ model predictions
    cf_model_scores = {}
    for item_id, score in cf_recommendations:
        if not np.isinf(score) and not np.isnan(score) and score > -1e10:
            cf_model_scores[item_id] = score
    
    # **LẤY ĐIỂM CB CHO TẤT CẢ CÁC SÂN**
    print(f"\n" + "="*70 + " TÍNH CB SCORES CHO TẤT CẢ SÂN " + "="*70)
    
    # Lấy top 3 sân có CF score cao nhất để làm input cho CB
    all_cf_scores = []
    
    # Thêm CF predictions
    for item_id, score in cf_model_scores.items():
        all_cf_scores.append((item_id, score, "CF_prediction"))
    
    # Thêm interaction scores
    for item_id, item_idx in recommender.item_map.items():
        interaction_score = user_row[item_idx]
        if interaction_score > 0:
            all_cf_scores.append((item_id, interaction_score, "interaction"))
    
    # Sắp xếp và lấy top 3 làm input cho CB
    sorted_all_cf = sorted(all_cf_scores, key=lambda x: x[1], reverse=True)
    cf_item_ids = [item_id for item_id, score, _ in sorted_all_cf[:3]]
    
    # Lấy CB recommendations
    cb_recommendations = recommender.cb_model.get_similar_items(
        cf_item_ids,
        n_recommendations=n_recommendations
    )
    
    # Tạo dictionary CB scores
    cb_scores = {}
    for item_id, score in cb_recommendations:
        cb_scores[item_id] = score

    # **TÍNH RATING BOOST CHO TẤT CẢ CÁC SÂN**
    print(f"\n" + "="*70 + " TÍNH RATING BOOST CHO TẤT CẢ SÂN " + "="*70)
    
    rating_boosts = {}
    for item_id in all_item_ids:
        if item_id in rating_stats:
            avg_rating = rating_stats[item_id]["average_rating"]
            review_count = rating_stats[item_id]["review_count"]
            
            # Công thức: 0.4 * (rating/5) + 0.6 * (log(1+reviews)/log(1001))
            rating_part = 0.4 * (avg_rating / 5.0)
            review_part = 0.6 * (np.log1p(review_count) / np.log1p(1000))
            rating_boost = rating_part + review_part
            rating_boosts[item_id] = rating_boost
        else:
            rating_boosts[item_id] = 0

    # **TÍNH FINAL SCORE CHO TẤT CẢ CÁC SÂN**
    print(f"\n" + "="*70 + " TÍNH FINAL SCORE CHO TẤT CẢ SÂN " + "="*70)
    
    # Tìm max CF score để normalize
    all_cf_values = []
    for item_id, item_idx in recommender.item_map.items():
        interaction_score = user_row[item_idx]
        if interaction_score > 0:
            all_cf_values.append(interaction_score)
        elif item_id in cf_model_scores:
            all_cf_values.append(cf_model_scores[item_id])
    
    max_cf = max(all_cf_values) if all_cf_values else 1.0
    print(f"🔧 Max CF score trong dataset: {max_cf}")
    
    # Tính điểm cho từng sân
    all_sport_center_scores = []
    
    for item_id in all_item_ids:
        item_idx = recommender.item_map[item_id]
        
        # 1. CF Score
        interaction_score = user_row[item_idx]
        if interaction_score > 0:
            # Sân đã có tương tác → dùng điểm gốc
            cf_score = interaction_score
            cf_source = "interaction"
        elif item_id in cf_model_scores:
            # Sân chưa tương tác → dùng CF model prediction
            cf_score = cf_model_scores[item_id]
            cf_source = "CF_prediction"
        else:
            cf_score = 0
            cf_source = "none"
        
        # 2. CB Score
        cb_score = cb_scores.get(item_id, 0)
        
        # 3. Rating Boost
        rating_boost = rating_boosts.get(item_id, 0)
        
        # 4. Normalize scores
        cf_normalized = cf_score / max_cf if max_cf > 0 else 0
        cb_normalized = cb_score  # CB đã ở dạng 0-1
        rating_normalized = rating_boost  # Rating boost đã ở dạng 0-1
        
        # 5. Tính hybrid score
        hybrid_score = (
            0.5 * cf_normalized + 
            0.3 * cb_normalized + 
            0.2 * rating_normalized
        )
        
        # 6. Scale to 1-5
        final_score = min(5.0, max(0.5, hybrid_score * 5.0))
        
        # Lấy thông tin sân
        sport_center_name = "Unknown"
        for sc in recommender.sport_centers_data:
            sc_id = sc.get("id") or str(sc.get("_id", ""))
            if sc_id == item_id:
                sport_center_name = sc.get("name", "Unknown")
                break
        
        # Lấy thông tin rating
        rating_info = ""
        if item_id in rating_stats:
            avg_rating = rating_stats[item_id]["average_rating"]
            review_count = rating_stats[item_id]["review_count"]
            rating_info = f"⭐{avg_rating:.1f}({review_count})"
        else:
            rating_info = "⭐0.0(0)"
        
        all_sport_center_scores.append({
            "item_id": item_id,
            "name": sport_center_name,
            "cf_score": cf_score,
            "cf_source": cf_source,
            "cb_score": cb_score,
            "rating_boost": rating_boost,
            "cf_normalized": cf_normalized,
            "cb_normalized": cb_normalized,
            "rating_normalized": rating_normalized,
            "hybrid_score": hybrid_score,
            "final_score": final_score,
            "rating_info": rating_info
        })
    
    # **HIỂN THỊ KẾT QUẢ**
    print(f"\n🏆 TOP 20 SÂN THỂ THAO ĐỀ XUẤT CHO USER {TARGET_USER_ID}:")
    print("="*120)
    print(f"{'#':>3} | {'Tên sân':30} | {'CF':>6} | {'CB':>6} | {'Rate':>6} | {'Final':>6} | {'Rating':>10} | {'CF Source':>12}")
    print("="*120)
    
    # Sắp xếp theo final score
    sorted_scores = sorted(all_sport_center_scores, key=lambda x: x["final_score"], reverse=True)
    
    for i, sport_center in enumerate(sorted_scores[:20]):
        name = sport_center["name"][:28] + ".." if len(sport_center["name"]) > 30 else sport_center["name"]
        
        print(f"{i+1:>3} | {name:30} | "
              f"{sport_center['cf_score']:6.1f} | "
              f"{sport_center['cb_score']:6.3f} | "
              f"{sport_center['rating_boost']:6.3f} | "
              f"{sport_center['final_score']:6.2f} | "
              f"{sport_center['rating_info']:>10} | "
              f"{sport_center['cf_source']:>12}")
    
    # **THỐNG KÊ TỔNG QUAN**
    print(f"\n📊 THỐNG KÊ TỔNG QUAN:")
    
    # Thống kê CF sources
    cf_sources = {}
    for sc in all_sport_center_scores:
        source = sc["cf_source"]
        cf_sources[source] = cf_sources.get(source, 0) + 1
    
    print(f"   📈 CF Sources: {cf_sources}")
    
    # Thống kê điểm số
    final_scores = [sc["final_score"] for sc in all_sport_center_scores]
    print(f"   📊 Final Score - Min: {min(final_scores):.2f}, Max: {max(final_scores):.2f}, Avg: {np.mean(final_scores):.2f}")
    
    cf_scores = [sc["cf_score"] for sc in all_sport_center_scores if sc["cf_score"] > 0]
    if cf_scores:
        print(f"   📈 CF Scores - Min: {min(cf_scores):.1f}, Max: {max(cf_scores):.1f}, Avg: {np.mean(cf_scores):.1f}")
    
    cb_scores = [sc["cb_score"] for sc in all_sport_center_scores if sc["cb_score"] > 0]
    if cb_scores:
        print(f"   🎯 CB Scores - Min: {min(cb_scores):.3f}, Max: {max(cb_scores):.3f}, Avg: {np.mean(cb_scores):.3f}")
    
    rating_boosts = [sc["rating_boost"] for sc in all_sport_center_scores if sc["rating_boost"] > 0]
    if rating_boosts:
        print(f"   ⭐ Rating Boosts - Min: {min(rating_boosts):.3f}, Max: {max(rating_boosts):.3f}, Avg: {np.mean(rating_boosts):.3f}")
    
    # **CHI TIẾT TOP 5**
    print(f"\n🔍 CHI TIẾT TOP 5 SÂN:")
    print("="*100)
    
    for i, sc in enumerate(sorted_scores[:5]):
        print(f"\n{i+1}. {sc['name']}")
        print(f"   📍 ID: {sc['item_id']}")
        print(f"   📊 Điểm chi tiết:")
        print(f"      - CF Score: {sc['cf_score']:6.1f} → Normalized: {sc['cf_normalized']:6.3f} (50%) [{sc['cf_source']}]")
        print(f"      - CB Score: {sc['cb_score']:6.3f} → Normalized: {sc['cb_normalized']:6.3f} (30%)")
        print(f"      - Rating:   {sc['rating_boost']:6.3f} → Normalized: {sc['rating_normalized']:6.3f} (20%) [{sc['rating_info']}]")
        print(f"   🏆 Hybrid: {sc['hybrid_score']:.3f} → Final: {sc['final_score']:.2f}/5")

    return sorted_scores

# Main
if __name__ == "__main__":
    # Tải biến môi trường
    load_dotenv()
    
    # Khởi tạo DataProcessor
    db_url = os.environ.get("MONGODB_URI")
    db_name = os.environ.get("DB_NAME") 
    
    print("\n" + "="*80)
    print(f"PHÂN TÍCH CHI TIẾT ĐỀ XUẤT CẢI TIẾN")
    print("="*80)
    print(f"Kết nối đến: {db_url}, database: {db_name}")
    
    try:
        processor = DataProcessor(db_url, db_name)
        
        # Thử lấy dữ liệu
        print("\n" + "="*30 + " KIỂM TRA DỮ LIỆU CƠ BẢN " + "="*30)
        bookings_df, centers_df, customers_df = processor.get_all_data()
        print(f"📊 THỐNG KÊ DỮ LIỆU CƠ BẢN:")
        print(f"   - Bookings: {len(bookings_df)} rows")
        print(f"   - Sport Centers: {len(centers_df)} rows")
        print(f"   - Customers: {len(customers_df)} rows")
        
        # Sửa chữa dữ liệu nếu cần
        print("\n" + "="*30 + " SỬA CHỮA DỮ LIỆU " + "="*30)
        print("🔧 Đang sửa chữa dữ liệu booking...")
        repair_stats = processor.repair_booking_data()
        print(f"✅ Hoàn thành sửa chữa dữ liệu")
        
        # Phân tích chi tiết đề xuất cho khách hàng
        test_recommendations()
        
    except Exception as e:
        print(f"\n❌ LỖI: {str(e)}")
        traceback.print_exc()

    # Cập nhật hàm main
    if __name__ == "__main__":
        # Tải biến môi trường
        load_dotenv()
        
        # Khởi tạo DataProcessor
        db_url = os.environ.get("MONGODB_URI")
        db_name = os.environ.get("DB_NAME") 
        
        print("\n" + "="*80)
        print(f"TÍNH ĐIỂM CHO TẤT CẢ CÁC SÂN CỦA CUSTOMER")
        print("="*80)
        print(f"Kết nối đến: {db_url}, database: {db_name}")
        
        try:
            processor = DataProcessor(db_url, db_name)
            
            # Thử lấy dữ liệu
            print("\n" + "="*30 + " KIỂM TRA DỮ LIỆU CƠ BẢN " + "="*30)
            bookings_df, centers_df, customers_df = processor.get_all_data()
            print(f"📊 THỐNG KÊ DỮ LIỆU CƠ BẢN:")
            print(f"   - Bookings: {len(bookings_df)} rows")
            print(f"   - Sport Centers: {len(centers_df)} rows")
            print(f"   - Customers: {len(customers_df)} rows")
            
            # Sửa chữa dữ liệu nếu cần
            print("\n" + "="*30 + " SỬA CHỮA DỮ LIỆU " + "="*30)
            print("🔧 Đang sửa chữa dữ liệu booking...")
            repair_stats = processor.repair_booking_data()
            print(f"✅ Hoàn thành sửa chữa dữ liệu")
            
            # Tính điểm cho tất cả các sân
            all_scores = test_all_recommendations()
            
        except Exception as e:
            print(f"\n❌ LỖI: {str(e)}")
            traceback.print_exc()