import numpy as np
from .collaborative import CollaborativeFiltering
from .content_based import ContentBasedFiltering
from .data_processor import DataProcessor
from scipy.sparse import csr_matrix

class HybridRecommender:
    def __init__(self, alpha=0.7):

        self.alpha = alpha
        self.cf_model = CollaborativeFiltering()
        self.cb_model = ContentBasedFiltering()
        self.data_processor = DataProcessor()
        self.is_trained = False
        self.trained = False 
        
        self.user_map = {}
        self.item_map = {}
        self.interaction_matrix = None
        self.sport_centers_data = []
        self.rating_stats = {}

    def train(self, db_url=None, db_name=None):
        try:
            if db_url and db_name:
                self.data_processor = DataProcessor(db_url, db_name)
            
            print("🔍 VALIDATION D'LUCKY DATA TRƯỚC KHI TRAIN:")
            try:
                dlucky_bookings, dlucky_comments, dlucky_center = self.data_processor.validate_dlucky_data()
                print(f"✅ Validation hoàn thành: {len(dlucky_bookings)} bookings, {len(dlucky_comments)} comments")
                
                TARGET_USER = "685fd55992323fa1a9574ef2"
                target_user_found = False
                for customer in self.data_processor.customer_data:
                    if isinstance(customer, dict) and customer.get("_id") == TARGET_USER:
                        target_user_found = True
                        print(f"✅ Target user {TARGET_USER} found in customer data")
                        break
                
                if not target_user_found:
                    print(f"❌ Target user {TARGET_USER} NOT FOUND in customer data")
                    print(f"📋 Available customers: {[c.get('_id', 'no_id') for c in self.data_processor.customer_data[:5]]}")
            
            except Exception as validation_error:
                print(f"⚠️ Warning during D'Lucky validation: {validation_error}")
                print("Continuing with training...")
                import traceback
                traceback.print_exc()
        
            print("🔄 Đang chuẩn bị dữ liệu...")
            prep_result = self.data_processor.prepare_data_for_lightfm()
            
            if len(prep_result) != 4:
                print("❌ Lỗi chuẩn bị dữ liệu: kết quả không đúng định dạng")
                return False
            
            self.user_map, self.item_map, self.interaction_matrix, self.sport_centers_data = prep_result
            
            if len(self.user_map) == 0 or len(self.item_map) == 0:
                print("❌ Không có đủ dữ liệu để huấn luyện")
                return False
            
            if self.interaction_matrix.size == 0:
                print("❌ Ma trận tương tác trống")
                return False
            
            print(f"📊 Dữ liệu đã chuẩn bị:")
            print(f"   - Users: {len(self.user_map)}")
            print(f"   - Items: {len(self.item_map)}")
            print(f"   - Sport Centers Data: {len(self.sport_centers_data)}")
            print(f"   - Interaction Matrix Shape: {self.interaction_matrix.shape}")
            
            if self.sport_centers_data:
                sample_center = self.sport_centers_data[0]
                print(f"📋 Sample sport center keys: {list(sample_center.keys())}")
                print(f"📋 Sample center name: {sample_center.get('name', 'Unknown')}")
            
            print("🔄 Đang tính rating stats...")
            self._calculate_rating_stats()
            print(f"📊 Rating stats cho {len(self.rating_stats)} sân")
            
            print("🔄 Đang huấn luyện CF model...")
            print(f"   - Interaction matrix type: {type(self.interaction_matrix)}")
            print(f"   - Interaction matrix shape: {self.interaction_matrix.shape}")
            cf_success = self.cf_model.train(self.interaction_matrix)
            print(f"✅ CF training result: {cf_success}")
            
            print("🔄 Đang huấn luyện CB model...")
            print(f"   - Sport centers data length: {len(self.sport_centers_data)}")
            if self.sport_centers_data:
                print(f"   - First center keys: {list(self.sport_centers_data[0].keys())}")
            
            cb_success = self.cb_model.train(self.sport_centers_data)
            print(f"✅ CB training result: {cb_success}")
            
            self.is_trained = cf_success and cb_success
            self.trained = self.is_trained
            
            if self.is_trained:
                print("✅ Huấn luyện hybrid model thành công!")
            else:
                print("❌ Huấn luyện hybrid model thất bại!")
                print(f"   - CF Success: {cf_success}")
                print(f"   - CB Success: {cb_success}")
                
            return self.is_trained
            
        except Exception as e:
            print(f"❌ Lỗi khi huấn luyện hybrid model: {str(e)}")
            import traceback
            traceback.print_exc()
            self.is_trained = False
            self.trained = False
            return False

    def _calculate_rating_stats(self):
        print("📊 Đang tính toán rating statistics...")
        
        self.rating_stats = {}
        
        for comment in self.data_processor.comment_data:
            if isinstance(comment, dict) and "sportCenterId" in comment and "rating" in comment:
                sport_center_id = comment["sportCenterId"]
                rating = comment.get("rating", 0)
                
                if sport_center_id not in self.rating_stats:
                    self.rating_stats[sport_center_id] = {
                        "ratings": [],
                        "review_count": 0
                    }
                
                if rating > 0:
                    self.rating_stats[sport_center_id]["ratings"].append(rating)
                    self.rating_stats[sport_center_id]["review_count"] += 1
        
        for sport_center_id, stats in self.rating_stats.items():
            if stats["ratings"]:
                stats["average_rating"] = sum(stats["ratings"]) / len(stats["ratings"])
            else:
                stats["average_rating"] = 0
        
        print(f"📊 Đã tính rating cho {len(self.rating_stats)} sân thể thao")

    def get_recommendations(self, user_id, n_recommendations=10):

        try:
            DLUCKY_ID = "6867d7a8992cc6ba1dce84df"
            
            print(f"\n" + "="*70 + " TÍNH CF SCORES CHO TẤT CẢ SÂN " + "="*70)
            
            if user_id not in self.user_map:
                print(f"❌ User {user_id} không tồn tại trong training data")
                print(f"📋 Available users: {list(self.user_map.keys())[:5]}...")
                return self._get_recommendations_for_new_user(n_recommendations)
            
            all_item_ids = list(self.item_map.keys())
            
            user_idx = self.user_map[user_id]
            if hasattr(self.interaction_matrix, 'toarray'):
                user_row = self.interaction_matrix[user_idx].toarray()[0]
            else:
                user_row = self.interaction_matrix[user_idx]
            
            has_interactions = np.count_nonzero(user_row) > 0
            if not has_interactions:
                print(f"⚠️ User {user_id} tồn tại trong user_map nhưng không có tương tác nào")
                print(f"👤 Xử lý như người dùng mới, sử dụng phương pháp đề xuất đặc biệt")
                return self._get_recommendations_for_new_user(n_recommendations)
            
            print(f"👤 User ID: {user_id} (index: {user_idx})")
            print(f"📊 Alpha (CF weight): {self.alpha}")
            print(f"📊 Beta (CB weight): {1 - self.alpha}")
            
            if DLUCKY_ID in self.item_map:
                dlucky_idx = self.item_map[DLUCKY_ID]
                dlucky_interaction = user_row[dlucky_idx]
                print(f"🎯 D'Lucky interaction matrix score: {dlucky_interaction} (user_idx: {user_idx}, item_idx: {dlucky_idx})")
                
                TARGET_USER = "685fd55992323fa1a9574ef2"
                if user_id == TARGET_USER:
                    print(f"✅ ĐANG TEST VỚI TARGET USER - D'Lucky nên có CF score = {dlucky_interaction}")
                else:
                    print(f"⚠️ ĐANG TEST VỚI USER KHÁC - Target user là {TARGET_USER}")
                    if TARGET_USER in self.user_map:
                        target_user_idx = self.user_map[TARGET_USER]
                        if hasattr(self.interaction_matrix, 'toarray'):
                            target_user_row = self.interaction_matrix[target_user_idx].toarray()[0]
                        else:
                            target_user_row = self.interaction_matrix[target_user_idx]
                        target_dlucky_score = target_user_row[dlucky_idx]
                        print(f"   📊 Target user {TARGET_USER} có D'Lucky score: {target_dlucky_score}")
            else:
                print(f"❌ D'Lucky {DLUCKY_ID} không có trong item_map!")
            
            if not isinstance(self.interaction_matrix, csr_matrix):
                interaction_matrix_csr = csr_matrix(self.interaction_matrix)
            else:
                interaction_matrix_csr = self.interaction_matrix
            
            try:
                cf_recommendations = self.cf_model.predict(
                    user_id,
                    self.user_map,
                    self.item_map,
                    n_recommendations=len(all_item_ids),
                    interaction_matrix=interaction_matrix_csr
                )
                
                cf_model_scores = {}
                for item_id, score in cf_recommendations:
                    if not np.isinf(score) and not np.isnan(score) and score > -1e10:
                        cf_model_scores[item_id] = score
            except Exception as cf_error:
                print(f"Lỗi khi tạo gợi ý cho user {user_id}: {str(cf_error)}")
                cf_model_scores = {}
            
            all_cf_scores = []
            
            for item_id, score in cf_model_scores.items():
                all_cf_scores.append((item_id, score, "CF_prediction"))
            
            for item_id, item_idx in self.item_map.items():
                interaction_score = user_row[item_idx]
                if interaction_score > 0:
                    all_cf_scores.append((item_id, interaction_score, "interaction"))
            
            print(f"\n" + "="*70 + " TÍNH CB SCORES CHO TẤT CẢ SÂN " + "="*70)
            
            sorted_all_cf = sorted(all_cf_scores, key=lambda x: x[1], reverse=True)
            cf_item_ids = [item_id for item_id, score, _ in sorted_all_cf[:3]]
            
            print(f"🔍 Tìm items tương tự với: {cf_item_ids}")
            
            cb_recommendations = self.cb_model.get_similar_items(
                cf_item_ids,
                n_recommendations=len(all_item_ids)
            )
            
            cb_scores = {}
            for item_id, score in cb_recommendations:
                cb_scores[item_id] = score
            
            print(f"✅ Trả về {len(cb_recommendations)} recommendations")
            
            print(f"\n" + "="*70 + " TÍNH RATING BOOST CHO TẤT CẢ SÂN " + "="*70)
            
            rating_boosts = {}
            for item_id in all_item_ids:
                rating_boosts[item_id] = self._calculate_rating_boost(item_id)
            
            print(f"\n" + "="*70 + " TÍNH FINAL SCORE CHO TẤT CẢ SÂN " + "="*70)
            
            all_recommendations = []
            
            all_cf_values = []
            for item_id, item_idx in self.item_map.items():
                interaction_score = user_row[item_idx]
                if interaction_score > 0:
                    all_cf_values.append(interaction_score)
                elif item_id in cf_model_scores:
                    all_cf_values.append(cf_model_scores[item_id])
            
            max_cf = max(all_cf_values) if all_cf_values else 1.0
            print(f"🔧 Max CF score trong dataset: {max_cf}")
            
            for item_id in all_item_ids:
                item_idx = self.item_map[item_id]
                
                interaction_score = user_row[item_idx]
                if interaction_score > 0:
                    cf_score = interaction_score
                    cf_source = "interaction"
                elif item_id in cf_model_scores:
                    cf_score = cf_model_scores[item_id]
                    cf_source = "CF_prediction"
                else:
                    cf_score = 0
                    cf_source = "none"
                
                cb_score = cb_scores.get(item_id, 0)
                
                rating_boost = rating_boosts.get(item_id, 0)
                
                cf_normalized = cf_score / max_cf if max_cf > 0 else 0
                cb_normalized = cb_score  
                rating_normalized = rating_boost  
                
                hybrid_score = (
                    0.5 * cf_normalized + 
                    0.3 * cb_normalized + 
                    0.2 * rating_normalized
                )
                
                final_score = min(5.0, max(0.5, hybrid_score * 5.0))
                
                sport_center_info = None
                for sc in self.sport_centers_data:
                    sc_id = sc.get("id") or str(sc.get("_id", ""))
                    if sc_id == item_id:
                        sport_center_info = sc
                        break
                
                if sport_center_info:
                    sport_center_name = sport_center_info.get("name", "Unknown")
                    
                    recommendation = {
                        "sportCenterId": item_id,
                        "name": sport_center_name,
                        "score": final_score,
                        "reason": f"Hybrid recommendation based on collaborative and content filtering",
                        "details": {
                            "cf_score": cf_score,
                            "cb_score": cb_score,
                            "rating_boost": rating_boost,
                            "cf_normalized": cf_normalized,
                            "cb_normalized": cb_normalized,
                            "rating_normalized": rating_normalized,
                            "hybrid_score": hybrid_score,
                            "cf_source": cf_source
                        }
                    }
                    
                    all_recommendations.append(recommendation)
                else:
                    print(f"⚠️ Không tìm thấy thông tin cho sport center ID: {item_id}")
            
            sorted_recommendations = sorted(
                all_recommendations, 
                key=lambda x: x['score'], 
                reverse=True
            )
            
            print(f"\n🏆 TOP {min(20, len(sorted_recommendations))} SÂN THỂ THAO ĐỀ XUẤT CHO USER {user_id}:")
            print("="*120)
            print(f"{'#':>3} | {'Tên sân':30} | {'CF':>6} | {'CB':>6} | {'Rate':>6} | {'Final':>6} | {'Rating':>10} | {'CF Source':>12}")
            print("="*120)
            
            cf_sources = {}
            cf_scores_list = []
            cb_scores_list = []
            rating_boosts_list = []
            final_scores_list = []
            
            for i, rec in enumerate(sorted_recommendations[:20]):
                name = rec["name"][:28] + ".." if len(rec["name"]) > 30 else rec["name"]
                cf_score = rec["details"]["cf_score"]
                cb_score = rec["details"]["cb_score"]
                rating_boost = rec["details"]["rating_boost"]
                final_score = rec["score"]
                cf_source = rec["details"]["cf_source"]
                
                cf_sources[cf_source] = cf_sources.get(cf_source, 0) + 1
                if cf_score > 0:
                    cf_scores_list.append(cf_score)
                cb_scores_list.append(cb_score)
                rating_boosts_list.append(rating_boost)
                final_scores_list.append(final_score)
                
                rating_info = ""
                if rec["sportCenterId"] in self.rating_stats:
                    stats = self.rating_stats[rec["sportCenterId"]]
                    avg_rating = stats.get("average_rating", 0)
                    review_count = stats.get("review_count", 0)
                    rating_info = f"⭐{avg_rating:.1f}({review_count})"
                else:
                    rating_info = "⭐0.0(0)"
                
                cf_source_short = cf_source[:10] + ".." if len(cf_source) > 12 else cf_source
                
                print(f"{i+1:3d} | {name:30} | {cf_score:6.1f} | {cb_score:6.3f} | {rating_boost:6.3f} | {final_score:6.2f} | {rating_info:>10} | {cf_source_short:>12}")
            
            print(f"\n📊 THỐNG KÊ TỔNG QUAN:")
            print(f"   📈 CF Sources: {cf_sources}")
            if final_scores_list:
                print(f"   📊 Final Score - Min: {min(final_scores_list):.2f}, Max: {max(final_scores_list):.2f}, Avg: {sum(final_scores_list)/len(final_scores_list):.2f}")
            if cf_scores_list:
                print(f"   📈 CF Scores - Min: {min(cf_scores_list):.1f}, Max: {max(cf_scores_list):.1f}, Avg: {sum(cf_scores_list)/len(cf_scores_list):.1f}")
            if cb_scores_list:
                print(f"   🎯 CB Scores - Min: {min(cb_scores_list):.3f}, Max: {max(cb_scores_list):.3f}, Avg: {sum(cb_scores_list)/len(cb_scores_list):.3f}")
            if rating_boosts_list:
                print(f"   ⭐ Rating Boosts - Min: {min(rating_boosts_list):.3f}, Max: {max(rating_boosts_list):.3f}, Avg: {sum(rating_boosts_list)/len(rating_boosts_list):.3f}")
            
            print(f"\n🔍 CHI TIẾT TOP 5 SÂN:")
            print("="*100)
            
            for i, rec in enumerate(sorted_recommendations[:5]):
                details = rec["details"]
                cf_score = details["cf_score"]
                cb_score = details["cb_score"] 
                rating_boost = details["rating_boost"]
                cf_normalized = details["cf_normalized"]
                cb_normalized = details["cb_normalized"]
                rating_normalized = details["rating_normalized"]
                hybrid_score = details["hybrid_score"]
                cf_source = details["cf_source"]
                
                rating_info = "⭐0.0(0)"
                if rec["sportCenterId"] in self.rating_stats:
                    stats = self.rating_stats[rec["sportCenterId"]]
                    avg_rating = stats.get("average_rating", 0)
                    review_count = stats.get("review_count", 0)
                    rating_info = f"⭐{avg_rating:.1f}({review_count})"
                
                print(f"\n{i+1}. {rec['name']}")
                print(f"   📍 ID: {rec['sportCenterId']}")
                print(f"   📊 Điểm chi tiết:")
                print(f"      - CF Score: {cf_score:6.1f} → Normalized: {cf_normalized:6.3f} (50%) [{cf_source}]")
                print(f"      - CB Score: {cb_score:6.3f} → Normalized: {cb_normalized:6.3f} (30%)")
                print(f"      - Rating: {rating_boost:8.3f} → Normalized: {rating_normalized:6.3f} (20%) [{rating_info}]")
                print(f"   🏆 Hybrid: {hybrid_score:.3f} → Final: {rec['score']:.2f}/5")
            
            final_results = sorted_recommendations[:n_recommendations]
            return final_results
            
        except Exception as e:
            print(f"❌ Lỗi trong get_recommendations: {str(e)}")
            import traceback
            traceback.print_exc()
            return []

    def _calculate_rating_boost(self, sport_center_id):

        if sport_center_id not in self.rating_stats:
            return 0.0
        
        stats = self.rating_stats[sport_center_id]
        avg_rating = stats.get("average_rating", 0)
        review_count = stats.get("review_count", 0)
        
        rating_part = 0.4 * (avg_rating / 5.0)
        review_part = 0.6 * (np.log1p(review_count) / np.log1p(1000))
        
        return rating_part + review_part

    def _get_recommendations_for_new_user(self, n_recommendations):
        try:
            all_items = list(self.item_map.keys())
            
            popular_items = all_items[:5] 
            
            cb_recommendations = self.cb_model.get_similar_items(
                popular_items,
                n_recommendations=len(all_items)
            )
            
            cb_scores = {}
            for item_id, score in cb_recommendations:
                cb_scores[item_id] = score
            
            final_scores = []
            
            for item_id in all_items:
                cb_score = cb_scores.get(item_id, 0)
                rating_boost = self._calculate_rating_boost(item_id)
                
                hybrid_score =  rating_boost
                final_score = min(5.0, max(0.5, hybrid_score * 5.0))
                
                sport_center_name = "Unknown"
                for sc in self.sport_centers_data:
                    sc_id = sc.get("id") or str(sc.get("_id", ""))
                    if sc_id == item_id:
                        sport_center_name = sc.get("name", "Unknown")
                        break
                
                final_scores.append({
                    "sport_center_id": item_id,
                    "name": sport_center_name,
                    "score": final_score,
                    "cf_score": 0, 
                    "cb_score": cb_score,
                    "rating_boost": rating_boost,
                    "hybrid_components": {
                        "cf_normalized": 0,
                        "cb_normalized": cb_score,
                        "rating_normalized": rating_boost,
                        "hybrid_raw": hybrid_score
                    }
                })
            
            sorted_recommendations = sorted(final_scores, key=lambda x: x["score"], reverse=True)
            
            return sorted_recommendations[:n_recommendations]
            
        except Exception as e:
            print(f"❌ Lỗi khi tạo đề xuất cho user mới: {str(e)}")
            return []

    def get_user_preferences(self, user_id):
        if not self.is_trained or user_id not in self.user_map:
            return {}
        
        user_idx = self.user_map[user_id]
        if hasattr(self.interaction_matrix, 'toarray'):
            user_interactions = self.interaction_matrix[user_idx].toarray()[0]
        else:
            user_interactions = self.interaction_matrix[user_idx]
        
        interacted_items = []
        for item_id, item_idx in self.item_map.items():
            if user_interactions[item_idx] > 0:
                for sc in self.sport_centers_data:
                    sc_id = sc.get("id") or str(sc.get("_id", ""))
                    if sc_id == item_id:
                        interacted_items.append({
                            "sport_center_id": item_id,
                            "name": sc.get("name", "Unknown"),
                            "interaction_score": user_interactions[item_idx],
                            "rating": self.rating_stats.get(item_id, {}).get("average_rating", 0)
                        })
                        break
        
        return {
            "total_interactions": len(interacted_items),
            "interacted_centers": sorted(interacted_items, 
                                      key=lambda x: x["interaction_score"], 
                                      reverse=True)
        }