import os
import pandas as pd
import numpy as np
from pymongo import MongoClient
from dotenv import load_dotenv
from typing import Dict, List, Tuple, Any
from datetime import datetime

load_dotenv()

class DataProcessor:
    def __init__(self, mongodb_uri=None, db_name=None):
        self.client = MongoClient(mongodb_uri or os.getenv("MONGODB_URI", "mongodb://localhost:27017"))
        self.db = self.client[db_name or os.getenv("DB_NAME") or os.getenv("DATABASE_NAME") or "sport-booking"]
        
        self.booking_data = []
        self.sport_center_data = []
        self.comment_data = []
        self.customer_data = []
        
        try:
            print("Đang nạp dữ liệu từ MongoDB...")
            self.booking_data, self.sport_center_data, self.customer_data = self.get_all_data()
            print(f"Đã nạp: {len(self.booking_data)} bookings, {len(self.sport_center_data)} sport centers, {len(self.customer_data)} customers")
        except Exception as e:
            print(f"Lỗi khi nạp dữ liệu: {str(e)}")
    
    def get_all_data(self) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        raw_booking_data = list(self.db.bookings.find({
            "status": {"$in": ["completed", "paid", "commented"]}
        }))
        
        print(f"DEBUG: Raw booking data length: {len(raw_booking_data)}")
        
        self.booking_data = []
        string_bookings_count = 0
        dict_bookings_count = 0
        other_bookings_count = 0
        
        for idx, booking in enumerate(raw_booking_data):
            try:
                if isinstance(booking, dict):
                    dict_bookings_count += 1
                    booking_copy = booking.copy() 
                    booking_copy["_id"] = str(booking_copy["_id"]) 
                    booking_copy["customerId"] = str(booking_copy["customerId"]) if "customerId" in booking_copy else ""
                    booking_copy["courtId"] = str(booking_copy["courtId"]) if "courtId" in booking_copy else ""
                    booking_copy["sportCenterId"] = str(booking_copy["sportCenterId"]) if "sportCenterId" in booking_copy else ""
                    self.booking_data.append(booking_copy)
                
                elif isinstance(booking, str):
                    string_bookings_count += 1
                    if idx < 3:
                        print(f"DEBUG: String booking {idx} ({len(booking)} chars):")
                        print(f"Preview: {booking[:100]}...")
                        print(f"Contains ObjectId: {'ObjectId' in booking}")
                        print(f"Contains customerId: {'customerId' in booking}")
                        
                    converted = False
                    
                    try:
                        import json
                        import re
                        
                        json_str = booking
                        json_str = re.sub(r'ObjectId\([\'"]([^\'"]+)[\'"]\)', r'"\1"', json_str)
                        json_str = re.sub(r'ISODate\([\'"]([^\'"]+)[\'"]\)', r'"\1"', json_str)
                        
                        booking_dict = json.loads(json_str)
                        if isinstance(booking_dict, dict):
                            booking_dict["_id"] = str(booking_dict.get("_id", "")) 
                            booking_dict["customerId"] = str(booking_dict.get("customerId", ""))
                            booking_dict["courtId"] = str(booking_dict.get("courtId", ""))
                            booking_dict["sportCenterId"] = str(booking_dict.get("sportCenterId", ""))
                            self.booking_data.append(booking_dict)
                            converted = True
                    except Exception as json_err:
                        pass
                        
                    if not converted:
                        try:
                            import re
                            
                            object_id_match = re.search(r"ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                            customer_id_match = re.search(r"['\"]customerId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                            court_id_match = re.search(r"['\"]courtId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                            sport_center_id_match = re.search(r"['\"]sportCenterId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                            status_match = re.search(r"['\"]status['\"]\s*:\s*['\"]([^'\"]+)['\"]", booking)
                            

                            if object_id_match and customer_id_match:
                                booking_dict = {
                                    "_id": object_id_match.group(1),
                                    "customerId": customer_id_match.group(1),
                                    "status": status_match.group(1) if status_match else "unknown"
                                }
                                
                                if court_id_match:
                                    booking_dict["courtId"] = court_id_match.group(1)
                                    
                                if sport_center_id_match:
                                    booking_dict["sportCenterId"] = sport_center_id_match.group(1)
                                    
                                self.booking_data.append(booking_dict)
                                converted = True
                        except Exception as regex_err:
                            pass
                            
                    if not converted:
                        try:
                            import re
                            
                            python_str = booking
                            python_str = re.sub(r'ObjectId\([\'"]([^\'"]+)[\'"]\)', r'"\1"', python_str)
                            python_str = re.sub(r'ISODate\([\'"]([^\'"]+)[\'"]\)', r'"\1"', python_str)
                            
                            if python_str.strip().startswith('{') and python_str.strip().endswith('}'):
                                booking_dict = eval(python_str)
                                
                                if isinstance(booking_dict, dict):
                                    booking_dict["_id"] = str(booking_dict.get("_id", "")) 
                                    booking_dict["customerId"] = str(booking_dict.get("customerId", ""))
                                    booking_dict["courtId"] = str(booking_dict.get("courtId", ""))
                                    booking_dict["sportCenterId"] = str(booking_dict.get("sportCenterId", ""))
                                    self.booking_data.append(booking_dict)
                                    converted = True
                        except Exception as eval_err:
                            pass
                            
                    if not converted:
                        print(f"WARNING: Không thể chuyển đổi booking string sang dictionary: {booking[:50]}...")
                        
                else:
                    other_bookings_count += 1
                    print(f"WARNING: Bỏ qua booking với kiểu dữ liệu không hỗ trợ: {type(booking)}")
                    
            except Exception as e:
                print(f"ERROR khi xử lý booking [{idx}]: {str(e)}")
        
        missing_sport_center_id = 0
        courts_data = list(self.db.courts.find({}))
        court_to_center_map = {}
        
        for court in courts_data:
            if "sportCenterId" in court:
                court_to_center_map[str(court["_id"])] = str(court["sportCenterId"])
        
        for booking in self.booking_data:
            if isinstance(booking, dict) and "courtId" in booking and booking["courtId"]:
                if "sportCenterId" not in booking or not booking["sportCenterId"]:
                    court_id = booking["courtId"]
                    if court_id in court_to_center_map:
                        booking["sportCenterId"] = court_to_center_map[court_id]
                        missing_sport_center_id += 1
        
        if missing_sport_center_id > 0:
            print(f"Đã thêm sportCenterId cho {missing_sport_center_id} bookings")
        
        print(f"DEBUG: Thống kê bookings:")
        print(f"  - Dictionary: {dict_bookings_count}")
        print(f"  - String: {string_bookings_count}")
        print(f"  - Kiểu khác: {other_bookings_count}")
        print(f"  - Tổng số đã xử lý thành công: {len(self.booking_data)}/{len(raw_booking_data)}")
        
        courts_data = list(self.db.courts.find({}))
        self.sport_center_data = list(self.db.sportcenters.find({}))
        self.comment_data = list(self.db.comments.find({"status": "active"}))
        self.customer_data = list(self.db.customers.find({}, {"_id": 1, "name": 1, "email": 1}))
        
        court_to_center_map = {}
        for court in courts_data:
            if "sportCenterId" in court and "_id" in court:
                court_to_center_map[str(court["_id"])] = str(court["sportCenterId"])
        
        print(f"DEBUG: Tạo mapping từ {len(court_to_center_map)} courts đến sport centers")
        
        missing_sport_center_count = 0
        for booking in self.booking_data:
            if isinstance(booking, dict) and "courtId" in booking and booking["courtId"]:
                court_id = booking["courtId"]
                if court_id in court_to_center_map:
                    booking["sportCenterId"] = court_to_center_map[court_id]
                    missing_sport_center_count += 1
        
        if missing_sport_center_count > 0:
            print(f"DEBUG: Đã thêm sportCenterId cho {missing_sport_center_count} bookings")
        
        booking_mapping = {str(b["_id"]): b for b in self.booking_data if isinstance(b, dict) and "_id" in b}
        
        for comment in self.comment_data:
            if isinstance(comment, dict) and "bookingId" in comment:
                booking_id = str(comment["bookingId"])
                if booking_id in booking_mapping and "sportCenterId" in booking_mapping[booking_id]:
                    comment["sportCenterId"] = booking_mapping[booking_id]["sportCenterId"]
        
        self.sport_center_data = []
        for center in list(self.db.sportcenters.find({})):
            if isinstance(center, dict):
                center_copy = center.copy()
                if "_id" in center_copy:
                    center_copy["_id"] = str(center_copy["_id"])
                self.sport_center_data.append(center_copy)
        
        self.comment_data = []
        for comment in list(self.db.comments.find({"status": "active"})):
            if isinstance(comment, dict):
                comment_copy = comment.copy()
                for field in ["_id", "bookingId", "customerId", "sportCenterId"]:
                    if field in comment_copy:
                        comment_copy[field] = str(comment_copy[field])
                self.comment_data.append(comment_copy)
        
        self.customer_data = []
        for customer in list(self.db.customers.find({}, {"_id": 1, "name": 1, "email": 1})):
            if isinstance(customer, dict):
                customer_copy = customer.copy()
                if "_id" in customer_copy:
                    customer_copy["_id"] = str(customer_copy["_id"])
                self.customer_data.append(customer_copy)
        
        bookings_df = pd.DataFrame(self.booking_data) if self.booking_data else pd.DataFrame()
        centers_df = pd.DataFrame(self.sport_center_data) if self.sport_center_data else pd.DataFrame()
        customers_df = pd.DataFrame(self.customer_data) if self.customer_data else pd.DataFrame()
        
        return bookings_df, centers_df, customers_df
    
    def prepare_data_for_lightfm(self):
        print("="*30 + " CHUẨN BỊ DỮ LIỆU CHO LIGHTFM " + "="*30)
        
        bookings_df, centers_df, customers_df = self.get_all_data()
        
        print(f"📊 Số lượng dữ liệu: {len(bookings_df)} bookings, {len(centers_df)} sport centers, {len(customers_df)} customers")
        
        if bookings_df.empty or centers_df.empty or customers_df.empty:
            print("⚠️ CẢNH BÁO: Một hoặc nhiều DataFrame trống!")
            print(f"   - Bookings empty: {bookings_df.empty}")
            print(f"   - Centers empty: {centers_df.empty}")
            print(f"   - Customers empty: {customers_df.empty}")
            return {}, {}, np.array([]), []
        
        user_ids = customers_df["_id"].unique()
        item_ids = centers_df["_id"].unique()
        
        user_map = {user_id: idx for idx, user_id in enumerate(user_ids)}
        item_map = {item_id: idx for idx, item_id in enumerate(item_ids)}
        
        print(f"📍 Số lượng users: {len(user_map)}, items: {len(item_map)}")
        
        if len(user_map) == 0 or len(item_map) == 0:
            print("⚠️ CẢNH BÁO: Không có đủ dữ liệu để xây dựng ma trận tương tác")
            return user_map, item_map, np.array([]), []
        
        DLUCKY_ID = "6867d7a8992cc6ba1dce84df"
        TARGET_USER = "685fd55992323fa1a9574ef2"
        
        print(f"\n🔍 DEBUG D'LUCKY:")
        print(f"   - D'Lucky ID: {DLUCKY_ID}")
        print(f"   - Target User: {TARGET_USER}")
        
        booking_list = []
        comment_list = []
        
        if hasattr(self, 'booking_data') and self.booking_data:
            if isinstance(self.booking_data, list):
                booking_list = self.booking_data
            else:
                booking_list = bookings_df.to_dict('records')
        else:
            booking_list = bookings_df.to_dict('records')
        
        if hasattr(self, 'comment_data') and self.comment_data:
            if isinstance(self.comment_data, list):
                comment_list = self.comment_data
            else:
                comment_list = []
    
        dlucky_bookings = []
        for booking in booking_list:
            if isinstance(booking, dict):
                sport_center_id = booking.get("sportCenterId")
                customer_id = booking.get("customerId")
                if sport_center_id == DLUCKY_ID and customer_id == TARGET_USER:
                    dlucky_bookings.append(booking)
    
        print(f"   - Bookings D'Lucky cho user: {len(dlucky_bookings)}")
        for i, booking in enumerate(dlucky_bookings):
            print(f"     {i+1}. Booking ID: {booking.get('_id')}, Status: {booking.get('status')}")
    
        dlucky_comments = []
        for comment in comment_list:
            if isinstance(comment, dict):
                sport_center_id = comment.get("sportCenterId")
                customer_id = comment.get("customerId")
                if sport_center_id == DLUCKY_ID and customer_id == TARGET_USER:
                    dlucky_comments.append(comment)
    
        print(f"   - Comments D'Lucky cho user: {len(dlucky_comments)}")
        for i, comment in enumerate(dlucky_comments):
            rating = comment.get("rating", "no rating")
            print(f"     {i+1}. Comment ID: {comment.get('_id')}, Rating: {rating}")
    
        n_users = len(user_map)
        n_items = len(item_map)
        interactions = np.zeros((n_users, n_items))
        
        booking_interactions_count = 0
        for booking in booking_list:
            if isinstance(booking, dict):
                customer_id = booking.get("customerId")
                sport_center_id = booking.get("sportCenterId")
                
                if customer_id and sport_center_id and customer_id in user_map and sport_center_id in item_map:
                    user_idx = user_map[customer_id]
                    item_idx = item_map[sport_center_id]
                    interactions[user_idx, item_idx] += 1.0
                    booking_interactions_count += 1
                    
                    # DEBUG: Log D'Lucky interactions
                    if sport_center_id == DLUCKY_ID and customer_id == TARGET_USER:
                        print(f"   ✅ Tạo booking interaction: User {customer_id} -> D'Lucky {sport_center_id}")
                        print(f"      Matrix[{user_idx}][{item_idx}] = {interactions[user_idx, item_idx]}")
    
        print(f"✅ Đã tạo {booking_interactions_count} tương tác từ bookings")
        
        comment_interactions_count = 0
        for comment in comment_list:
            if isinstance(comment, dict):
                customer_id = comment.get("customerId")
                sport_center_id = comment.get("sportCenterId")
                rating = comment.get("rating", 0)
                
                if customer_id and sport_center_id and customer_id in user_map and sport_center_id in item_map and rating > 0:
                    user_idx = user_map[customer_id]
                    item_idx = item_map[sport_center_id]
                    interactions[user_idx, item_idx] += float(rating)
                    comment_interactions_count += 1
                    
                    if sport_center_id == DLUCKY_ID and customer_id == TARGET_USER:
                        print(f"   ✅ Tạo comment interaction: User {customer_id} -> D'Lucky {sport_center_id}")
                        print(f"      Matrix[{user_idx}][{item_idx}] += {rating} = {interactions[user_idx, item_idx]}")
    
        print(f"✅ Đã tạo {comment_interactions_count} tương tác từ comments")
        print(f"✅ Tổng số tương tác: {booking_interactions_count + comment_interactions_count}")
        
        if TARGET_USER in user_map and DLUCKY_ID in item_map:
            user_idx = user_map[TARGET_USER]
            item_idx = item_map[DLUCKY_ID]
            final_score = interactions[user_idx, item_idx]
            print(f"   🏆 Final matrix score cho D'Lucky: {final_score}")
        else:
            print(f"   ❌ D'Lucky hoặc User không có trong mappings!")
        
        nonzero_count = np.count_nonzero(interactions)
        density = nonzero_count / (n_users * n_items) if n_users * n_items > 0 else 0
        print(f"📊 Ma trận tương tác: {n_users}x{n_items}, phần tử khác 0: {nonzero_count}, mật độ: {density*100:.6f}%")
        
        sport_centers_data = []
        
        courts_data = list(self.db.courts.find({}))
        court_types_data = list(self.db.courttypes.find({}))
        
        court_type_map = {}
        for court_type in court_types_data:
            court_type_map[str(court_type["_id"])] = {
                "name": court_type.get("name", ""),
                "sport": court_type.get("sport", ""),
                "description": court_type.get("description", "")
            }
    
        print(f"📊 Loaded {len(court_type_map)} court types")
        
        sport_center_court_types = {}
        for court in courts_data:
            sport_center_id = str(court.get("sportCenterId", ""))
            court_type_id = str(court.get("courtTypeId", ""))
            
            if sport_center_id and court_type_id and court_type_id in court_type_map:
                if sport_center_id not in sport_center_court_types:
                    sport_center_court_types[sport_center_id] = set()
                
                court_type_info = court_type_map[court_type_id]
                sport_center_court_types[sport_center_id].add(court_type_info["name"])
                if court_type_info["sport"]:
                    sport_center_court_types[sport_center_id].add(court_type_info["sport"])
    
        print(f"📊 Mapped court types for {len(sport_center_court_types)} sport centers")
        
        for _, center in centers_df.iterrows():
            center_id = center["_id"]
            
            court_types_list = list(sport_center_court_types.get(center_id, []))
            
            center_data = {
                "id": center_id,
                "name": center.get("name", ""),
                "latitude": center.get("latitude", 0),
                "longitude": center.get("longitude", 0),
                "amenities": center.get("amenities", []),
                "courtTypes": court_types_list, 
                "address": {
                    "province": center.get("address", {}).get("province", ""),
                    "district": center.get("address", {}).get("district", ""),
                    "ward": center.get("address", {}).get("ward", ""),
                },
                "avgRating": center.get("avgRating", 0),
                "totalBookings": 0
            }
            
            if not bookings_df.empty:
                count = bookings_df[bookings_df["sportCenterId"] == center_id].shape[0]
                center_data["totalBookings"] = count
    
            sport_centers_data.append(center_data)
            
            if court_types_list:
                print(f"🏟️ {center.get('name', 'Unknown')}: {court_types_list}")

        return user_map, item_map, interactions, sport_centers_data
    
    def save_recommendations(self, user_id, recommendations):
        try:
            from bson import ObjectId
            
            try:
                if len(user_id) == 24:  
                    user_object_id = ObjectId(user_id)
                else:
                    user_object_id = user_id
            except:
                user_object_id = user_id
            
            cleaned_recommendations = []
            for rec in recommendations:
                cleaned_rec = {
                    "sportCenterId": rec.get("sportCenterId"),
                    "name": rec.get("name"),
                    "score": float(rec.get("score", 0)),
                    "reason": rec.get("reason", ""),
                    "address": rec.get("address", {}),
                    "description": rec.get("description", ""),
                    "avgRating": rec.get("avgRating", 0),
                    "totalBookings": rec.get("totalBookings", 0)
                }
                cleaned_recommendations.append(cleaned_rec)
            
            result = self.db.recommendations.update_one(
                {"userId": user_object_id},
                {
                    "$set": {
                        "recommendations": cleaned_recommendations,
                        "updatedAt": datetime.now()
                    },
                    "$setOnInsert": {
                        "userId": user_object_id,
                        "createdAt": datetime.now()
                    }
                },
                upsert=True
            )
            
            if result.upserted_id:
                print(f"✅ Tạo mới recommendations cho user {user_id}")
            elif result.modified_count > 0:
                print(f"🔄 Cập nhật recommendations cho user {user_id}")
            else:
                print(f"📋 Recommendations cho user {user_id} không thay đổi")
            
            return True
        except Exception as e:
            print(f"❌ Lỗi khi lưu recommendations cho user {user_id}: {e}")
            return False
    
    def get_saved_recommendations(self, user_id: str) -> List[Dict[str, Any]]:
        try:
            result = self.db.recommendations.find_one({"userId": user_id})
            if result:
                return result.get("recommendations", [])
            return []
        except Exception as e:
            print(f"Lỗi khi lấy recommendations: {e}")
            return []
    
    def repair_booking_data(self) -> Dict[str, Any]:
        try:
            raw_bookings = list(self.db.bookings.find({}))
            
            stats = {
                "total_bookings": len(raw_bookings),
                "string_bookings_found": 0,
                "fixed_bookings": 0,
                "bookings_errors": 0,
                "already_valid_bookings": 0,
                "other_types_bookings": 0
            }
            
            special_types = [booking for booking in raw_bookings if not isinstance(booking, dict) and not isinstance(booking, str)]
            if special_types:
                print(f"WARNING: Phát hiện {len(special_types)} booking có kiểu dữ liệu đặc biệt")
                stats["other_types_bookings"] = len(special_types)

            string_bookings = [b for b in raw_bookings if isinstance(b, str)]
            if string_bookings:
                print(f"DEBUG: Phân tích {len(string_bookings)} booking string")
                stats["string_bookings_found"] = len(string_bookings)
            
            for idx, booking in enumerate(raw_bookings):
                try:
                    if isinstance(booking, dict):
                        stats["already_valid_bookings"] += 1
                    elif isinstance(booking, str):
                        stats["string_bookings_found"] += 1
                    else:
                        print(f"WARNING: Booking có kiểu dữ liệu không xác định: {type(booking)}")
                        stats["bookings_errors"] += 1
                except Exception as e:
                    print(f"ERROR khi xử lý booking {idx}: {str(e)}")
                    stats["bookings_errors"] += 1
            
            from bson import ObjectId
            for idx, booking in enumerate(raw_bookings):
                if isinstance(booking, str):
                    try:
                        import json
                        import re
                        
                        json_str = booking
                        json_str = re.sub(r'ObjectId\([\'"]([^\'"]+)[\'"]\)', r'"\1"', json_str)
                        json_str = re.sub(r'ISODate\([\'"]([^\'"]+)[\'"]\)', r'"\1"', json_str)
                        
                        try:
                            booking_dict = json.loads(json_str)
                            
                            if isinstance(booking_dict, dict) and "_id" in booking_dict:
                                for field in ["_id", "customerId", "courtId", "sportCenterId"]:
                                    if field in booking_dict and isinstance(booking_dict[field], str):
                                        try:
                                            if booking_dict[field].startswith('ObjectId('):
                                                id_str = re.search(r'ObjectId\([\'"]([^\'"]+)[\'"]\)', booking_dict[field])
                                                if id_str:
                                                    booking_dict[field] = ObjectId(id_str.group(1))
                                            else:
                                                booking_dict[field] = ObjectId(booking_dict[field])
                                        except:
                                            pass 
                            
                            try:
                                result = self.db.bookings.replace_one(
                                    {"_id": booking_dict["_id"]},
                                    booking_dict,
                                    upsert=True
                                )
                                stats["fixed_bookings"] += 1
                                print(f"SUCCESS: Đã sửa booking {booking_dict['_id']} bằng JSON")
                            except Exception as e:
                                print(f"ERROR khi cập nhật booking: {str(e)}")
                                stats["bookings_errors"] += 1
                        except json.JSONDecodeError:
                            try:
                                object_id_match = re.search(r"ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                                customer_id_match = re.search(r"['\"]customerId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                                court_id_match = re.search(r"['\"]courtId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                                sport_center_id_match = re.search(r"['\"]sportCenterId['\"]\s*:\s*ObjectId\(['\"]([^'\"]+)['\"]\)", booking)
                                status_match = re.search(r"['\"]status['\"]\s*:\s*['\"]([^'\"]+)['\"]", booking)

                                if object_id_match and customer_id_match:
                                    booking_dict = {
                                        "_id": ObjectId(object_id_match.group(1)),
                                        "customerId": ObjectId(customer_id_match.group(1)),
                                        "status": status_match.group(1) if status_match else "unknown"
                                    }
                                    
                                    if court_id_match:
                                        booking_dict["courtId"] = ObjectId(court_id_match.group(1))
                                    
                                    if sport_center_id_match:
                                        booking_dict["sportCenterId"] = ObjectId(sport_center_id_match.group(1))
                                        
                                    try:
                                        result = self.db.bookings.replace_one(
                                            {"_id": booking_dict["_id"]},
                                            booking_dict,
                                            upsert=True
                                        )
                                        stats["fixed_bookings"] += 1
                                        print(f"SUCCESS: Đã sửa booking {booking_dict['_id']} bằng regex")
                                    except Exception as e:
                                        print(f"ERROR khi cập nhật booking: {str(e)}")
                                        stats["bookings_errors"] += 1
                            except Exception as e:
                                print(f"ERROR khi xử lý regex booking {idx}: {str(e)}")
                                stats["bookings_errors"] += 1
                    except Exception as e:
                        print(f"ERROR khi xử lý string booking {idx}: {str(e)}")
                        stats["bookings_errors"] += 1
            
            self.booking_data = []
            valid_bookings = list(self.db.bookings.find({
                "status": {"$in": ["completed", "paid", "commented"]}
            }))
            
            for booking in valid_bookings:
                if isinstance(booking, dict):
                    booking_copy = booking.copy()
                    if "_id" in booking_copy:
                        booking_copy["_id"] = str(booking_copy["_id"])
                    if "customerId" in booking_copy:
                        booking_copy["customerId"] = str(booking_copy["customerId"])
                    if "courtId" in booking_copy:
                        booking_copy["courtId"] = str(booking_copy["courtId"])
                    if "sportCenterId" in booking_copy:
                        booking_copy["sportCenterId"] = str(booking_copy["sportCenterId"])
                
                self.booking_data.append(booking_copy)
        
            missing_sport_center_id = 0
            courts_data = list(self.db.courts.find({}))
            court_to_center_map = {}
            
            for court in courts_data:
                if "sportCenterId" in court and "_id" in court:
                    court_to_center_map[str(court["_id"])] = str(court["sportCenterId"])
            
            for booking in self.booking_data:
                if "courtId" in booking and booking["courtId"] and ("sportCenterId" not in booking or not booking["sportCenterId"]):
                    court_id = booking["courtId"]
                    if court_id in court_to_center_map:
                        booking["sportCenterId"] = court_to_center_map[court_id]
                        
                        try:
                            orig_id = booking["_id"]
                            self.db.bookings.update_one(
                                {"_id": ObjectId(orig_id)}, 
                                {"$set": {"sportCenterId": ObjectId(court_to_center_map[court_id])}}
                            )
                            missing_sport_center_id += 1
                        except Exception as e:
                            print(f"ERROR khi cập nhật sportCenterId: {str(e)}")
            
            if missing_sport_center_id > 0:
                print(f"Đã thêm sportCenterId cho {missing_sport_center_id} bookings")
            
            raw_comments = list(self.db.comments.find({"status": "active"}))
            comments_fixed = 0
            
            booking_to_center_map = {}
            for booking in self.booking_data:
                if "_id" in booking and "sportCenterId" in booking and booking["sportCenterId"]:
                    booking_to_center_map[booking["_id"]] = booking["sportCenterId"]
            
            for comment in raw_comments:
                if isinstance(comment, dict) and "bookingId" in comment:
                    booking_id = str(comment["bookingId"])
                    if booking_id in booking_to_center_map:
                        try:
                            self.db.comments.update_one(
                                {"_id": comment["_id"]},
                                {"$set": {"sportCenterId": ObjectId(booking_to_center_map[booking_id])}}
                            )
                            comments_fixed += 1
                        except Exception as e:
                            print(f"ERROR khi cập nhật comment: {str(e)}")
        
            self.comment_data = []
            for comment in list(self.db.comments.find({"status": "active"})):
                if isinstance(comment, dict):
                    comment_copy = comment.copy()
                    for field in ["_id", "customerId", "bookingId", "sportCenterId"]:
                        if field in comment_copy:
                            comment_copy[field] = str(comment_copy[field])
                    self.comment_data.append(comment_copy)
            
            self.sport_center_data = []
            for center in list(self.db.sportcenters.find({})):
                if isinstance(center, dict):
                    center_copy = center.copy()
                    if "_id" in center_copy:
                        center_copy["_id"] = str(center_copy["_id"])
                    self.sport_center_data.append(center_copy)
            
            self.customer_data = []
            for customer in list(self.db.customers.find({}, {"_id": 1, "name": 1, "email": 1})):
                if isinstance(customer, dict):
                    customer_copy = customer.copy()
                    if "_id" in customer_copy:
                        customer_copy["_id"] = str(customer_copy["_id"])
                    self.customer_data.append(customer_copy)
            
            print(f"Đã nạp lại {len(self.booking_data)} bookings, {len(self.comment_data)} comments, "
                  f"{len(self.sport_center_data)} sport centers, {len(self.customer_data)} customers")
            
            return {
                "total_bookings": stats["total_bookings"],
                "string_bookings_found": stats["string_bookings_found"],
                "fixed_bookings": stats["fixed_bookings"],
                "bookings_errors": stats["bookings_errors"],
                "already_valid_bookings": stats["already_valid_bookings"],
                "valid_bookings_after_repair": len(self.booking_data),
                "comments_fixed": comments_fixed,
                "comments_total": len(self.comment_data)
            }
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            print(f"ERROR trong repair_booking_data: {str(e)}")
            return {"error": str(e)}

    def validate_dlucky_data(self):
        DLUCKY_ID = "6867d7a8992cc6ba1dce84df"
        TARGET_USER = "685fd55992323fa1a9574ef2"
        
        print(f"\n🔍 VALIDATION D'LUCKY DATA:")
        
        try:
            if not hasattr(self, 'booking_data') or not hasattr(self, 'comment_data') or not hasattr(self, 'sport_center_data'):
                print("⚠️ Dữ liệu chưa được load, đang load...")
                bookings_df, centers_df, customers_df = self.get_all_data()
                
                if hasattr(bookings_df, 'to_dict'):
                    self.booking_data = bookings_df.to_dict('records')
                if hasattr(centers_df, 'to_dict'):
                    self.sport_center_data = centers_df.to_dict('records')
        except Exception as load_error:
            print(f"❌ Lỗi khi load dữ liệu: {load_error}")
            return [], [], None
    
        dlucky_bookings = []
        
        booking_list = self.booking_data if isinstance(self.booking_data, list) else []
        for booking in booking_list:
            if isinstance(booking, dict):
                if booking.get("sportCenterId") == DLUCKY_ID:
                    dlucky_bookings.append({
                        "id": booking.get("_id"),
                        "customerId": booking.get("customerId"),
                        "status": booking.get("status"),
                        "is_target_user": booking.get("customerId") == TARGET_USER
                    })
        
        print(f"   📋 D'Lucky bookings: {len(dlucky_bookings)}")
        for booking in dlucky_bookings:
            print(f"      - {booking}")
        
        dlucky_comments = []
        
        comment_list = self.comment_data if isinstance(self.comment_data, list) else []
        for comment in comment_list:
            if isinstance(comment, dict):
                if comment.get("sportCenterId") == DLUCKY_ID:
                    dlucky_comments.append({
                        "id": comment.get("_id"),
                        "customerId": comment.get("customerId"),
                        "rating": comment.get("rating"),
                        "is_target_user": comment.get("customerId") == TARGET_USER
                    })
    
        print(f"   💬 D'Lucky comments: {len(dlucky_comments)}")
        for comment in dlucky_comments:
            print(f"      - {comment}")
    
        dlucky_center = None
        
        center_list = self.sport_center_data if isinstance(self.sport_center_data, list) else []
        for i, center in enumerate(center_list):
            if isinstance(center, dict):
                center_id = center.get("id") or str(center.get("_id", ""))
                if center_id == DLUCKY_ID:
                    dlucky_center = center
                    break
            elif isinstance(center, str):
                print(f"   ⚠️ Warning: Sport center at index {i} is string: {center[:100]}...")
    
        if dlucky_center:
            print(f"   🏟️ D'Lucky center found: {dlucky_center.get('name', 'Unknown')}")
        else:
            print(f"   ❌ D'Lucky center NOT FOUND in sport_center_data")
    
        return dlucky_bookings, dlucky_comments, dlucky_center