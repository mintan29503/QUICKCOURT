import uvicorn
from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.encoders import jsonable_encoder
from bson import ObjectId
import json
from recommendation.models import RecommendationRequest, RecommendationResponse
from recommendation.hybrid import HybridRecommender
from recommendation.data_processor import DataProcessor
from queue_manager import EventQueueManager
from typing import Dict, List
from datetime import datetime
from pydantic import BaseModel
import asyncio
import os
import numpy as np
import logging
import traceback
from datetime import datetime
import sys

app = FastAPI(title="Sport Center Recommendation API")

recommender = HybridRecommender()
data_processor = DataProcessor()
last_training_time = None

api_host = os.getenv("API_HOST", "localhost")
api_port = os.getenv("PORT", "8000")
api_url = f"http://{api_host}:{api_port}"

event_queue_manager = EventQueueManager(
    batch_interval=60,  
    max_queue_size=500, 
    api_url=api_url
)

@app.get("/")
def read_root():
    return {"message": "Sport Center Recommendation API", "status": "running"}

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "trained": recommender.trained,
        "last_training": last_training_time.isoformat() if last_training_time else None
    }

@app.post("/trigger-recommendation-update")
async def trigger_recommendation_update():
    result = event_queue_manager.add_event_to_queue()
    
    return {
        "message": "Event added to recommendation update queue",
        "queue_size": result["queue_size"]
    }

@app.post("/train")
async def train_model(background_tasks: BackgroundTasks):
    global last_training_time
    
    background_tasks.add_task(train_model_task)
    
    return {
        "message": "Model training started in background",
        "last_training": last_training_time.isoformat() if last_training_time else None
    }

def train_model_task():
    global last_training_time
    
    try:
        print("\n" + "="*80)
        print("BẮT ĐẦU HUẤN LUYỆN MÔ HÌNH (BACKGROUND)")
        print("="*80)
        
        print("\n🔧 KIỂM TRA VÀ SỬA CHỮA DỮ LIỆU BOOKING:")
        repair_stats = data_processor.repair_booking_data()
        print(f"   - Tổng số booking: {repair_stats.get('total', 0)}")
        print(f"   - Số booking string phát hiện: {repair_stats.get('string_bookings_found', 0)}")
        print(f"   - Số booking đã sửa: {repair_stats.get('fixed', 0)}")
        print(f"   - Số booking hợp lệ: {repair_stats.get('already_valid', 0)}")
        print(f"   - Số lỗi: {repair_stats.get('errors', 0)}")
        
        bookings_count = len(data_processor.booking_data) if hasattr(data_processor, 'booking_data') else 0
        centers_count = len(data_processor.sport_center_data) if hasattr(data_processor, 'sport_center_data') else 0
        comment_count = len(data_processor.comment_data) if hasattr(data_processor, 'comment_data') else 0
        customer_count = len(data_processor.customer_data) if hasattr(data_processor, 'customer_data') else 0
        
        print(f"\n📊 TỔNG HỢP DỮ LIỆU:")
        print(f"   - Số lượng bookings: {bookings_count}")
        print(f"   - Số lượng sport centers: {centers_count}")
        print(f"   - Số lượng comments: {comment_count}")
        print(f"   - Số lượng customers: {customer_count}")
        
        start_time = datetime.now()
        
        print("\n🏋️ ĐANG HUẤN LUYỆN MÔ HÌNH...")
        success = recommender.train()
        
        if success:
            last_training_time = datetime.now()
            training_duration = (last_training_time - start_time).total_seconds()
            
            log_training_results(recommender, data_processor, start_time)
            
            print(f"\nHuấn luyện mô hình hoàn thành lúc {last_training_time} (sau {training_duration:.2f} giây)")
        else:
            print("\n❌ HUẤN LUYỆN MÔ HÌNH THẤT BẠI")
    except Exception as e:
        print(f"\n❌ LỖI KHI HUẤN LUYỆN MÔ HÌNH: {str(e)}")
        import traceback
        traceback.print_exc()

@app.post("/recommendations", response_model=RecommendationResponse)
async def get_recommendations(request: RecommendationRequest):
    try:
        saved_recommendations = data_processor.get_saved_recommendations(request.userId)
        
        if saved_recommendations:
            print(f"Returning saved recommendations for user {request.userId}")
            return RecommendationResponse(
                userId=request.userId,
                recommendations=saved_recommendations,
            )
        
        if not recommender.trained:
            print("Model not trained, training now...")
            await train_model(BackgroundTasks())
        
        try:
            print(f"Generating new recommendations for user {request.userId}")
            recommendations = recommender.get_recommendations(
                request.userId, 
                n_recommendations=request.count
            )
            
            if not recommendations:
                print(f"No recommendations found for user {request.userId}")
                return RecommendationResponse(
                    userId=request.userId,
                    recommendations=[],
                )
            
            print(f"Saving {len(recommendations)} recommendations for user {request.userId}")
            data_processor.save_recommendations(request.userId, recommendations)
            
            update_time = None
            try:
                rec_doc = data_processor.db.recommendations.find_one({"userId": request.userId})
                if rec_doc and "updatedAt" in rec_doc:
                    update_time = rec_doc["updatedAt"]
            except:
                pass
            
            return RecommendationResponse(
                userId=request.userId,
                recommendations=recommendations,
                createdAt=datetime.now(),
                updatedAt=update_time
            )
        except Exception as e:
            import traceback
            print(f"Error generating recommendations: {str(e)}")
            traceback.print_exc()
            
            return RecommendationResponse(
                userId=request.userId,
                recommendations=[]
            )
    except Exception as e:
        import traceback
        print(f"General error in recommendations endpoint: {str(e)}")
        traceback.print_exc()
        
        return RecommendationResponse(
            userId=request.userId,
            recommendations=[]
        )

@app.post("/update-user-recommendations/{user_id}")
async def update_user_recommendations(user_id: str, background_tasks: BackgroundTasks):
    print(f"Received request to update recommendations for user {user_id}")
    background_tasks.add_task(update_user_recommendations_task, user_id)
    
    return {"message": f"Updating recommendations for user {user_id} in background"}

def update_user_recommendations_task(user_id: str):
    try:
        print("\n" + "="*80)
        print(f"CẬP NHẬT GỢI Ý CHO USER {user_id}")
        print("="*80)
        
        print("\n🔄 ĐANG TẢI LẠI DỮ LIỆU MỚI NHẤT...")
        data_processor.get_all_data(force_refresh=True)  
        
        print("\n🔧 KIỂM TRA VÀ SỬA CHỮA DỮ LIỆU BOOKING:")
        repair_stats = data_processor.repair_booking_data()
        print(f"   - Tổng số booking: {repair_stats.get('total', 0)}")
        
        print("\n🏋️ ĐANG HUẤN LUYỆN LẠI MÔ HÌNH VỚI DỮ LIỆU MỚI...")
        start_time = datetime.now()
        success = recommender.train()
        if not success:
            print("❌ Huấn luyện mô hình thất bại")
            return
        print(f"✅ Huấn luyện mô hình thành công sau {(datetime.now() - start_time).total_seconds():.2f} giây")
        
        user_bookings = [
            booking for booking in data_processor.booking_data 
            if str(booking.get("customerId")) == user_id
        ]
        user_comments = [
            comment for comment in data_processor.comment_data 
            if str(comment.get("customerId")) == user_id
        ]
        print(f"\n📊 DỮ LIỆU CỦA USER {user_id}:")
        print(f"   - Số lượng bookings: {len(user_bookings)}")
        print(f"   - Số lượng comments: {len(user_comments)}")
        
        if user_id not in recommender.user_map:
            print(f"⚠️ User {user_id} không tồn tại trong dữ liệu huấn luyện")
            print(f"📋 Users có sẵn (mẫu): {list(recommender.user_map.keys())[:5]}")
            return
        
        print(f"\n🔍 ĐANG TẠO GỢI Ý CHO USER {user_id}...")
        user_idx = recommender.user_map[user_id]
        
        if hasattr(recommender, 'interaction_matrix'):
            matrix = recommender.interaction_matrix
            user_row = matrix[user_idx]
            user_interaction_count = np.count_nonzero(user_row)
            print(f"   👤 User index: {user_idx}")
            print(f"   📊 Tổng số tương tác: {user_interaction_count}")
        
        recommendations = recommender.get_recommendations(user_id, n_recommendations=8)
        
        if recommendations:
            print(f"✅ Đã tạo {len(recommendations)} gợi ý cho user {user_id}")
            for i, rec in enumerate(recommendations[:5]):  # Hiển thị 5 gợi ý đầu tiên
                print(f"   {i+1}. {rec.get('name', 'N/A')} (ID: {rec.get('sportCenterId', 'N/A')}) - Score: {rec.get('score', 0):.4f}")
                print(f"      Lý do: {rec.get('reason', 'Không có lý do')}")
            
            try:
                existing_rec = data_processor.db.recommendations.find_one({"userId": user_id})
                
                if existing_rec:
                    result = data_processor.db.recommendations.update_one(
                        {"userId": user_id},
                        {
                            "$set": {
                                "recommendations": recommendations,
                                "updatedAt": datetime.now()
                            }
                        }
                    )
                    print(f"💾 Đã cập nhật recommendations trong database (modified_count: {result.modified_count})")
                else:
                    new_rec = {
                        "userId": user_id,
                        "recommendations": recommendations,
                        "createdAt": datetime.now(),
                        "updatedAt": datetime.now()
                    }
                    result = data_processor.db.recommendations.insert_one(new_rec)
                    print(f"💾 Đã tạo mới recommendations trong database (inserted_id: {result.inserted_id})")
                
                verification = data_processor.db.recommendations.find_one({"userId": user_id})
                if verification:
                    print(f"✅ Xác nhận trong database: cập nhật lúc {verification.get('updatedAt')}")
                else:
                    print("⚠️ Không thể xác nhận recommendations trong database")
            except Exception as db_error:
                print(f"❌ Lỗi khi lưu vào database: {db_error}")
        else:
            print(f"⚠️ Không có gợi ý nào được tạo cho user {user_id}")
        
        print(f"Cập nhật recommendations cho user {user_id} hoàn tất")
        print("="*80 + "\n")
    except Exception as e:
        print(f"❌ LỖI khi cập nhật gợi ý cho user {user_id}: {e}")
        import traceback
        traceback.print_exc()

@app.get("/debug/training-data/{user_id}", tags=["debug"])
async def get_training_data(user_id: str):
    try:
        if not recommender.trained:
            return {"error": "Model chưa được huấn luyện"}
            
        if user_id not in recommender.user_map:
            return {
                "user_found": False,
                "message": f"User ID {user_id} không tồn tại trong dữ liệu huấn luyện",
                "all_users_count": len(recommender.user_map),
                "sample_users": list(recommender.user_map.keys())[:5] if recommender.user_map else []
            }
        
        user_idx = recommender.user_map[user_id]
        
        user_bookings = [
            booking for booking in data_processor.booking_data 
            if str(booking.get("customerId")) == user_id
        ]
        
        user_comments = [
            comment for comment in data_processor.comment_data 
            if str(comment.get("customerId")) == user_id
        ]
        
        user_interactions = []
        if hasattr(recommender, 'interaction_matrix'):
            interaction_matrix = recommender.interaction_matrix
            if user_idx < interaction_matrix.shape[0]:
                user_row = interaction_matrix[user_idx].toarray()[0]
                item_indices = user_row.nonzero()[0]
                
                for item_idx in item_indices:
                    item_id = next((k for k, v in recommender.item_map.items() if v == item_idx), None)
                    if item_id:
                        user_interactions.append({
                            "item_id": item_id,
                            "score": float(user_row[item_idx]),
                            "item_name": next((sc["name"] for sc in data_processor.sport_center_data if str(sc.get("_id")) == item_id), "Unknown")
                        })
        
        return {
            "user_found": True,
            "user_id": user_id,
            "user_idx": user_idx,
            "bookings_count": len(user_bookings),
            "comments_count": len(user_comments),
            "interactions_count": len(user_interactions),
            "sample_bookings": user_bookings[:5] if user_bookings else [],
            "sample_comments": user_comments[:5] if user_comments else [],
            "interactions": sorted(user_interactions, key=lambda x: x["score"], reverse=True)
        }
    except Exception as e:
        print(f"Error getting training data for user {user_id}: {str(e)}")
        return {"error": f"Lỗi khi lấy dữ liệu huấn luyện: {str(e)}"}

@app.get("/debug/all-training-data", tags=["debug"])
async def get_all_training_data():
    try:
        processor = DataProcessor()
        
        bookings_info = []
        if hasattr(processor, 'booking_data'):
            for booking in processor.booking_data:
                if isinstance(booking, dict):
                    info = {
                        "customerId": str(booking.get("customerId", "")),
                        "courtId": str(booking.get("courtId", "")),
                        "status": booking.get("status", ""),
                        "price": booking.get("price", 0),
                        "sportCenterId": str(booking.get("sportCenterId", "")),
                        "createdAt": booking.get("createdAt", "").isoformat() if isinstance(booking.get("createdAt"), datetime) else booking.get("createdAt"),
                        "updatedAt": booking.get("updatedAt", "").isoformat() if isinstance(booking.get("updatedAt"), datetime) else booking.get("updatedAt"),
                    }
                    bookings_info.append(info)
        
        comments_info = []
        if hasattr(processor, 'comment_data'):
            for comment in processor.comment_data:
                if isinstance(comment, dict):
                    info = {
                        "customerId": str(comment.get("customerId", "")),
                        "bookingId": str(comment.get("bookingId", "")),
                        "rating": comment.get("rating", 0),
                        "content": comment.get("content", ""),
                        "status": comment.get("status", ""),
                        "createdAt": comment.get("createdAt", "").isoformat() if isinstance(comment.get("createdAt"), datetime) else comment.get("createdAt"),
                        "updatedAt": comment.get("updatedAt", "").isoformat() if isinstance(comment.get("updatedAt"), datetime) else comment.get("updatedAt"),
                    }
                    comments_info.append(info)
        
        centers_info = []
        if hasattr(processor, 'sport_center_data'):
            for center in processor.sport_center_data:
                if isinstance(center, dict):
                    info = {
                        "_id": str(center.get("_id", "")),
                        "name": center.get("name", ""),
                        "address": center.get("address", ""),
                        "phone": center.get("phone", ""),
                        "email": center.get("email", ""),
                        "description": center.get("description", ""),
                        "price": center.get("price", 0),
                        "services": center.get("services", []),
                        "createdAt": center.get("createdAt", "").isoformat() if isinstance(center.get("createdAt"), datetime) else center.get("createdAt"),
                        "updatedAt": center.get("updatedAt", "").isoformat() if isinstance(center.get("updatedAt"), datetime) else center.get("updatedAt"),
                    }
                    centers_info.append(info)
        
        customers_info = []
        if hasattr(processor, 'customer_data'):
            for customer in processor.customer_data:
                if isinstance(customer, dict):
                    info = {
                        "_id": str(customer.get("_id", "")),
                        "name": customer.get("name", ""),
                        "email": customer.get("email", ""),
                        "phone": customer.get("phone", ""),
                        "createdAt": customer.get("createdAt", "").isoformat() if isinstance(customer.get("createdAt"), datetime) else customer.get("createdAt"),
                        "updatedAt": customer.get("updatedAt", "").isoformat() if isinstance(customer.get("updatedAt"), datetime) else customer.get("updatedAt"),
                    }
                    customers_info.append(info)
        
        interaction_stats = {}
        if hasattr(recommender, 'interaction_matrix') and recommender.interaction_matrix is not None:
            matrix = recommender.interaction_matrix
            interaction_stats["matrix_shape"] = matrix.shape
            interaction_stats["nonzero_elements"] = int(np.count_nonzero(matrix))
            total_elements = matrix.shape[0] * matrix.shape[1] if matrix.shape[0] * matrix.shape[1] > 0 else 1
            interaction_stats["density"] = float(interaction_stats["nonzero_elements"] / total_elements)
        else:
            interaction_stats["matrix_shape"] = "Not available"
            interaction_stats["nonzero_elements"] = 0
            interaction_stats["density"] = 0.0
            print("⚠️ Warning: interaction_matrix is None or not available")
        
        return {
            "success": True,
            "data": {
                "bookings": bookings_info,
                "comments": comments_info,
                "sport_centers": centers_info,
                "customers": customers_info,
                "interaction_matrix": interaction_stats
            }
        }
        
    except Exception as e:
        print(f"Error getting all training data: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "error": str(e)
        }

@app.post("/train-sync")
async def train_model_sync():
    global last_training_time
    
    try:
        print("\n" + "="*80)
        print("BẮT ĐẦU HUẤN LUYỆN MÔ HÌNH")
        print("="*80)
        
        print("\n🔧 KIỂM TRA VÀ SỬA CHỮA DỮ LIỆU BOOKING:")
        repair_stats = data_processor.repair_booking_data()
        print(f"   - Tổng số booking: {repair_stats.get('total', 0)}")
        print(f"   - Số booking string phát hiện: {repair_stats.get('string_bookings_found', 0)}")
        print(f"   - Số booking đã sửa: {repair_stats.get('fixed', 0)}")
        print(f"   - Số booking hợp lệ: {repair_stats.get('already_valid', 0)}")
        print(f"   - Số lỗi: {repair_stats.get('errors', 0)}")
        
        bookings_count = len(data_processor.booking_data) if hasattr(data_processor, 'booking_data') else 0
        centers_count = len(data_processor.sport_center_data) if hasattr(data_processor, 'sport_center_data') else 0
        comment_count = len(data_processor.comment_data) if hasattr(data_processor, 'comment_data') else 0
        customer_count = len(data_processor.customer_data) if hasattr(data_processor, 'customer_data') else 0
        
        print(f"\n📊 TỔNG HỢP DỮ LIỆU:")
        print(f"   - Số lượng bookings: {bookings_count}")
        print(f"   - Số lượng sport centers: {centers_count}")
        print(f"   - Số lượng comments: {comment_count}")
        print(f"   - Số lượng customers: {customer_count}")
        
        start_time = datetime.now()
        
        print("\n🏋️ ĐANG HUẤN LUYỆN MÔ HÌNH...")
        success = recommender.train()
        
        if success:
            last_training_time = datetime.now()
            training_duration = (last_training_time - start_time).total_seconds()
            
            log_training_results(recommender, data_processor, start_time)
            
            stats = {
                "total_bookings": bookings_count,
                "total_sport_centers": centers_count,
                "total_customers": customer_count,
                "total_comments": comment_count,
                "training_duration_seconds": training_duration
            }
            
            interaction_stats = None
            if hasattr(recommender, 'interaction_matrix'):
                matrix = recommender.interaction_matrix
                nonzero = np.count_nonzero(matrix)
                density = nonzero / (matrix.shape[0] * matrix.shape[1]) if matrix.shape[0] * matrix.shape[1] > 0 else 0
                
                interaction_stats = {
                    "matrix_shape": matrix.shape,
                    "nonzero_entries": int(nonzero),
                    "density": float(density)
                }
            
            print(f"\nHuấn luyện mô hình hoàn thành lúc {last_training_time}")
            return {
                "success": True,
                "message": "Huấn luyện mô hình thành công",
                "trained": recommender.trained,
                "last_training_time": last_training_time.isoformat(),
                "stats": stats,
                "interaction_stats": interaction_stats
            }
        else:
            print("\n❌ HUẤN LUYỆN MÔ HÌNH THẤT BẠI")
            return {
                "success": False,
                "message": "Huấn luyện mô hình thất bại",
                "error": "Lỗi không xác định trong quá trình huấn luyện"
            }
    except Exception as e:
        print(f"\n❌ LỖI KHI HUẤN LUYỆN MÔ HÌNH: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "message": "Huấn luyện mô hình thất bại",
            "error": str(e)
        }

@app.get("/debug/prepare-data")
async def debug_data_preparation():
    try:
        bookings_df, centers_df, customers_df = data_processor.get_all_data()
        
        result = {
            "bookings": {
                "count": len(bookings_df),
                "columns": list(bookings_df.columns) if not bookings_df.empty else [],
                "sample": bookings_df.head(3).to_dict('records') if not bookings_df.empty else []
            },
            "centers": {
                "count": len(centers_df),
                "columns": list(centers_df.columns) if not centers_df.empty else [],
                "sample": centers_df.head(3).to_dict('records') if not centers_df.empty else []
            },
            "customers": {
                "count": len(customers_df),
                "columns": list(customers_df.columns) if not customers_df.empty else [],
                "sample": customers_df.head(3).to_dict('records') if not customers_df.empty else []
            }
        }
        
        try:
            user_map, item_map, interactions, sport_centers_data = data_processor.prepare_data_for_lightfm()
            
            result["preparation"] = {
                "user_count": len(user_map),
                "item_count": len(item_map),
                "interaction_shape": interactions.shape,
                "non_zero_count": int(np.sum(interactions > 0)),
                "sport_centers_count": len(sport_centers_data)
            }
        except Exception as prep_err:
            result["preparation_error"] = str(prep_err)
        
        return result
    except Exception as e:
        return {"error": str(e)}


@app.get("/model-status")
async def get_model_status():
    
    stats = {
        "total_bookings": len(data_processor.booking_data) if hasattr(data_processor, 'booking_data') else 0,
        "total_comments": len(data_processor.comment_data) if hasattr(data_processor, 'comment_data') else 0,
        "total_sport_centers": len(data_processor.sport_center_data) if hasattr(data_processor, 'sport_center_data') else 0,
        "total_customers": len(data_processor.customer_data) if hasattr(data_processor, 'customer_data') else 0
    }
    
    interaction_stats = None
    if hasattr(recommender, 'interaction_matrix'):
        matrix = recommender.interaction_matrix
        nonzero = np.count_nonzero(matrix) 
        density = nonzero / (matrix.shape[0] * matrix.shape[1]) if matrix.shape[0] * matrix.shape[1] > 0 else 0
        
        user_interaction_counts = {}
        for user_id, user_idx in recommender.user_map.items():
            if user_idx < matrix.shape[0]:
                user_row = matrix[user_idx].toarray()[0]
                item_indices = user_row.nonzero()[0]
                
                interaction_count = len(item_indices)
                user_interaction_counts[user_id] = interaction_count
        
        top_users = sorted(user_interaction_counts.items(), key=lambda x: x[1], reverse=True)[:10]
        
        interaction_stats = {
            "matrix_shape": matrix.shape,
            "nonzero_entries": int(nonzero),
            "density": float(density),
            "top_users": [{"user_id": k, "interactions": v} for k, v in top_users]
        }
    
    print(f"DEBUG /model-status: recommender.trained = {recommender.trained}")
    print(f"DEBUG /model-status: last_training_time = {last_training_time}")
    
    return {
        "trained": recommender.trained,
        "last_training_time": last_training_time.isoformat() if last_training_time else None,
        "stats": stats,
        "interaction_stats": interaction_stats
    }

@app.get("/debug/recommendations/{user_id}")
async def get_debug_recommendations(user_id: str):
    try:
        saved_recommendations = data_processor.get_saved_recommendations(user_id)
        
        if recommender.trained:
            new_recommendations = recommender.get_recommendations(user_id)
        else:
            new_recommendations = []
        
        return {
            "user_id": user_id,
            "saved_recommendations": saved_recommendations,
            "new_recommendations": new_recommendations,
            "last_updated": datetime.now().isoformat()
        }
    except Exception as e:
        return {"error": str(e)}

@app.post("/repair-booking-data")
async def repair_booking_data():
    try:
        repair_stats = data_processor.repair_booking_data()
        
        return {
            "success": True,
            "message": "Đã hoàn thành quá trình kiểm tra và sửa chữa dữ liệu",
            "stats": repair_stats
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "message": f"Lỗi khi sửa chữa dữ liệu: {str(e)}"
        }

@app.post("/repair-booking-data-detailed")
async def repair_booking_data_detailed():
    try:
        raw_bookings = list(data_processor.db.bookings.find({}).limit(100))
        
        string_bookings = []
        dict_bookings = []
        other_bookings = []
        
        for idx, booking in enumerate(raw_bookings):
            if isinstance(booking, str):
                if len(string_bookings) < 3:  
                    string_bookings.append({
                        "index": idx,
                        "type": type(booking).__name__,
                        "content_preview": booking[:200] + "..." if len(booking) > 200 else booking,
                        "length": len(booking)
                    })
            elif isinstance(booking, dict):
                if len(dict_bookings) < 3: 
                    dict_sample = {
                        "index": idx,
                        "type": type(booking).__name__,
                        "fields": list(booking.keys()),
                    }
                    for field in ["_id", "customerId", "courtId", "status", "price"]:
                        if field in booking:
                            dict_sample[field] = str(booking[field])
                    dict_bookings.append(dict_sample)
            else:
                other_bookings.append({
                    "index": idx,
                    "type": type(booking).__name__
                })
        
        repair_stats = data_processor.repair_booking_data()
        
        success = recommender.train()
        
        return {
            "analysis": {
                "total_bookings": len(raw_bookings),
                "string_booking_samples": string_bookings,
                "dict_booking_samples": dict_bookings,
                "other_booking_types": other_bookings
            },
            "repair_stats": repair_stats,
            "model_retrained": success
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "message": f"Lỗi khi sửa chữa dữ liệu: {str(e)}"
        }

def log_training_results(recommender, data_processor, start_time=None):
    print("\n" + "="*80)
    print("✅ HUẤN LUYỆN THÀNH CÔNG" + (f" sau {(datetime.now() - start_time).total_seconds():.2f} giây" if start_time else ""))
    print("="*80)
    
    print("\n🔢 MA TRẬN TƯƠNG TÁC:")
    if hasattr(recommender, 'interaction_matrix'):
        matrix = recommender.interaction_matrix
        nonzero = np.count_nonzero(matrix)
        density = nonzero / (matrix.shape[0] * matrix.shape[1]) if matrix.shape[0] * matrix.shape[1] > 0 else 0
        
        print(f"   - Kích thước: {matrix.shape}")
        print(f"   - Số phần tử khác 0: {nonzero}")
        print(f"   - Mật độ: {density*100:.6f}%")
        
        if hasattr(recommender, 'user_map'):
            user_interactions = {}
            for user_id, user_idx in recommender.user_map.items():
                if user_idx < matrix.shape[0]:
                    row = matrix[user_idx]
                    count = np.count_nonzero(row)
                    if count > 0:
                        user_interactions[user_id] = int(count)
            
            top_users = sorted(user_interactions.items(), key=lambda x: x[1], reverse=True)[:3]
            print(f"\n🔍 KIỂM TRA MẪU TƯƠNG TÁC:")
            for user_id, count in top_users:
                user_idx = recommender.user_map[user_id]
                print(f"   - User {user_id} (idx {user_idx}): {count} tương tác")
    else:
        print("   - Không tìm thấy ma trận tương tác")
    
    print(f"\n💾 ĐANG TẠO VÀ LƯU RECOMMENDATIONS CHO TẤT CẢ CUSTOMERS...")
    
    if recommender.trained and hasattr(recommender, 'user_map'):
        total_customers = len(recommender.user_map)
        successful_saves = 0
        failed_saves = 0
        updated_customers = 0
        new_customers = 0
        
        print(f"   📊 Tổng số customers cần xử lý: {total_customers}")
        
        for i, customer_id in enumerate(recommender.user_map.keys()):
            try:
                recommendations = recommender.get_recommendations(customer_id, n_recommendations=8)
                
                if recommendations:
                    existing_rec = data_processor.db.recommendations.find_one({"userId": customer_id})
                    
                    if existing_rec:
                        result = data_processor.db.recommendations.update_one(
                            {"userId": customer_id},
                            {
                                "$set": {
                                    "recommendations": recommendations,
                                    "updatedAt": datetime.now()
                                }
                            }
                        )
                        if result.modified_count > 0:
                            updated_customers += 1
                    else:
                        new_rec = {
                            "userId": customer_id,
                            "recommendations": recommendations,
                            "createdAt": datetime.now(),
                            "updatedAt": datetime.now()
                        }
                        data_processor.db.recommendations.insert_one(new_rec)
                        new_customers += 1
                    
                    successful_saves += 1
                    
                    if (i + 1) % 10 == 0 or (i + 1) == total_customers:
                        print(f"   📈 Tiến độ: {i + 1}/{total_customers} customers ({((i + 1)/total_customers)*100:.1f}%)")
                else:
                    failed_saves += 1
                    print(f"   ⚠️ Không thể tạo recommendations cho customer {customer_id}")
                    
            except Exception as save_error:
                failed_saves += 1
                print(f"   ❌ Lỗi khi lưu recommendations cho customer {customer_id}: {save_error}")
        
        print(f"\n📊 KẾT QUẢ LƯU RECOMMENDATIONS:")
        print(f"   ✅ Thành công: {successful_saves}/{total_customers}")
        print(f"   🆕 Customers mới: {new_customers}")
        print(f"   🔄 Customers cập nhật: {updated_customers}")
        print(f"   ❌ Thất bại: {failed_saves}")
        print(f"   📈 Tỷ lệ thành công: {(successful_saves/total_customers)*100:.1f}%")
    else:
        print("   ⚠️ Không thể tạo recommendations - model chưa được huấn luyện hoặc không có user_map")
    
    if recommender.trained:
        TARGET_USER_ID = "685fd55992323fa1a9574ef2"  # User có tương tác với D'Lucky
        DLUCKY_ID = "6867d7a8992cc6ba1dce84df"
        
        print(f"\n🧪 KIỂM TRA GỢI Ý CHO TARGET USER {TARGET_USER_ID}:")
        
        if TARGET_USER_ID in recommender.user_map:
            test_user = TARGET_USER_ID
            user_idx = recommender.user_map[TARGET_USER_ID]
            
            if hasattr(recommender, 'interaction_matrix'):
                matrix = recommender.interaction_matrix
                user_row = matrix[user_idx]
                user_interaction_count = np.count_nonzero(user_row)
                print(f"   👤 User index: {user_idx}")
                print(f"   📊 Tổng số tương tác: {user_interaction_count}")
                
                if DLUCKY_ID in recommender.item_map:
                    dlucky_idx = recommender.item_map[DLUCKY_ID]
                    dlucky_interaction = matrix[user_idx, dlucky_idx]
                    print(f"   🎯 Tương tác với D'Lucky: {dlucky_interaction}")
                else:
                    print(f"   ❌ D'Lucky không có trong item_map")
            
            print(f"\n🔄 Đang tạo gợi ý để test...")
            
        else:
            print(f"   ❌ Target user {TARGET_USER_ID} KHÔNG có trong user_map")
            print(f"   📋 Available users: {list(recommender.user_map.keys())[:5]}...")
            test_user = next(iter(recommender.user_map.keys()), None)
            print(f"   🔄 Sử dụng user thay thế: {test_user}")
        
        if test_user:
            try:
                test_recs = recommender.get_recommendations(test_user, n_recommendations=20)
                
                if test_recs:
                    print(f"\n✅ KIỂM TRA ĐỀ XUẤT CHO USER {test_user}:")
                    
                    for i, rec in enumerate(test_recs[:8]):
                        print(f"   {i+1}. {rec['name']} (ID: {rec.get('sportCenterId', 'N/A')}) - Score: {rec['score']:.4f}")
                        print(f"      Lý do: {rec.get('reason', 'Không có lý do')}")
                    
                    dlucky_found = False
                    dlucky_position = -1
                    dlucky_details = None
                    
                    for i, rec in enumerate(test_recs):
                        if "d'lucky" in rec['name'].lower() or "dlucky" in rec['name'].lower():
                            dlucky_found = True
                            dlucky_position = i + 1
                            dlucky_details = rec
                            break
                    
                    if dlucky_found:
                        print(f"\n🎯 TÌM THẤY D'LUCKY:")
                        print(f"   📍 Vị trí: {dlucky_position}/{len(test_recs)}")
                        print(f"   📊 Score: {dlucky_details['score']:.4f}")
                        print(f"   💾 Sẽ được lưu vào DB: {'✅ Có' if dlucky_position <= 8 else '❌ Không (ngoài top 8)'}")
                        if 'details' in dlucky_details:
                            details = dlucky_details['details']
                            print(f"   📈 CF Score: {details.get('cf_score', 'N/A')}")
                            print(f"   🎯 CB Score: {details.get('cb_score', 'N/A')}")
                            print(f"   ⭐ Rating Boost: {details.get('rating_boost', 'N/A')}")
                            print(f"   🔄 CF Source: {details.get('cf_source', 'N/A')}")
                    else:
                        print(f"\n❌ KHÔNG TÌM THẤY D'LUCKY trong {len(test_recs)} kết quả")
                else:
                    print(f"   ⚠️ Không có gợi ý nào được tạo cho user {test_user}")
                    
            except Exception as rec_error:
                print(f"   ❌ Lỗi khi tạo gợi ý: {rec_error}")
                import traceback
                traceback.print_exc()
        else:
            print("   ❌ Không có user nào để test")
    
    print("\n" + "="*80)
    print(f"💾 TRẠNG THÁI: {'✅ Đã huấn luyện và lưu recommendations thành công' if recommender.trained else '❌ Huấn luyện thất bại'}")
    print("="*80 + "\n")

@app.get("/debug/connection-check")
async def check_data_connections():
    try:
        results = {}
        
        court_to_center_map = {}
        courts_data = list(data_processor.db.courts.find({}))
        
        for court in courts_data:
            if "sportCenterId" in court:
                court_to_center_map[str(court["_id"])] = str(court["sportCenterId"])
        
        bookings_with_court = 0
        bookings_with_sport_center = 0
        bookings_total = 0
        
        bookings = list(data_processor.db.bookings.find({"status": {"$in": ["completed", "paid", "commented"]}}))
        bookings_total = len(bookings)
        
        for booking in bookings:
            if isinstance(booking, dict) and "courtId" in booking:
                bookings_with_court += 1
                court_id = str(booking["courtId"])
                if court_id in court_to_center_map:
                    bookings_with_sport_center += 1
        
        results["booking_court_connection"] = {
            "total_bookings": bookings_total,
            "bookings_with_court": bookings_with_court,
            "bookings_with_sport_center": bookings_with_sport_center,
            "percentage_connected": f"{bookings_with_sport_center/bookings_total*100:.2f}%" if bookings_total > 0 else "0%"
        }
        
        comments_total = 0
        comments_with_booking = 0
        comments_with_sport_center = 0
        
        comments = list(data_processor.db.comments.find({"status": "active"}))
        comments_total = len(comments)
        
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
        
        results["comment_booking_connection"] = {
            "total_comments": comments_total,
            "comments_with_booking": comments_with_booking,
            "comments_with_sport_center": comments_with_sport_center,
            "percentage_connected": f"{comments_with_sport_center/comments_total*100:.2f}%" if comments_total > 0 else "0%"
        }
        
        return results
    except Exception as e:
        return {"error": str(e)}

class CustomJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, ObjectId):
            return str(obj)
        return super().default(obj)

def custom_jsonable_encoder(obj, **kwargs):
    if isinstance(obj, ObjectId):
        return str(obj)
    
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, ObjectId):
                obj[k] = str(v)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            if isinstance(item, ObjectId):
                obj[i] = str(item)
    
    return jsonable_encoder(obj, **kwargs)

app.json_encoder = CustomJSONEncoder

if __name__ == "__main__":
    try:
        print("\n" + "="*80)
        print("KHỞI ĐỘNG ML SERVICE")
        print("="*80)
        print(f"MongoDB URI: {os.getenv('MONGODB_URI')}")
        print(f"DB Name: {os.getenv('DB_NAME') or os.getenv('DATABASE_NAME')}")
        
        try:
            data_processor.client.admin.command('ping')
            print("\n✅ KẾT NỐI MONGODB THÀNH CÔNG")
            
            collection_names = data_processor.db.list_collection_names()
            print(f"Collections có sẵn: {collection_names}")
            
            booking_count = data_processor.db.bookings.count_documents({"status": {"$in": ["completed", "paid", "commented"]}})
            print(f"Tìm thấy {booking_count} bookings với trạng thái hợp lệ")
            
            print("\n🔧 KIỂM TRA VÀ SỬA CHỮA DỮ LIỆU BOOKING:")
            repair_stats = data_processor.repair_booking_data()
            print(f"   - Tổng số booking: {repair_stats.get('total', 0)}")
            print(f"   - Số booking string phát hiện: {repair_stats.get('string_bookings_found', 0)}")
            print(f"   - Số booking đã sửa: {repair_stats.get('fixed', 0)}")
            print(f"   - Số booking hợp lệ: {repair_stats.get('already_valid', 0)}")
            print(f"   - Số lỗi: {repair_stats.get('errors', 0)}")
        except Exception as db_err:
            print(f"❌ LỖI KẾT NỐI MONGODB: {db_err}")
        
        print("\n🏋️ ĐANG HUẤN LUYỆN MÔ HÌNH BAN ĐẦU...")
        start_time = datetime.now()
        if recommender.train():
            last_training_time = datetime.now()
            print(f"✅ HUẤN LUYỆN THÀNH CÔNG ({(last_training_time - start_time).total_seconds():.2f}s)")
            
            log_training_results(recommender, data_processor, start_time)
        else:
            print("❌ HUẤN LUYỆN THẤT BẠI")
    except Exception as e:
        print(f"❌ LỖI KHỞI ĐỘNG ML SERVICE: {e}")
        traceback.print_exc()
    
    print("\n" + "="*80)
    print("KHỞI ĐỘNG FASTAPI SERVER")
    print("="*80)
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)