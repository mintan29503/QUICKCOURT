import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Tuple, Dict, Any

class ContentBasedFiltering:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(
            max_features=1000,
            stop_words=None, 
            ngram_range=(1, 2),  
            min_df=1,
            max_df=0.95
        )
        self.sport_centers_data = []
        self.trained = False
        self.similarity_matrix = None
        self.item_ids = []
        
    def train(self, sport_centers_data):
        try:
            if not sport_centers_data or len(sport_centers_data) == 0:
                print("❌ Không có dữ liệu sport centers để huấn luyện CB model")
                return False
            
            print(f"📊 Đang huấn luyện CB model với {len(sport_centers_data)} sport centers...")
            print("="*100)
            print("🏟️ THÔNG TIN CHI TIẾT CÁC SÂN ĐỂ TÍNH CB SCORE")
            print("="*100)
            
            self.sport_centers_data = sport_centers_data
            
            documents = []
            valid_centers = 0
            
            self.item_ids = []
            
            for i, center in enumerate(sport_centers_data):
                try:
                    item_id = self._get_item_id(center)
                    self.item_ids.append(item_id)
                    
                    self._log_sport_center_details(center, i + 1)
                    
                    features = self._extract_features(center)
                    if features and features.strip() and features != "no_features":
                        documents.append(features)
                        valid_centers += 1
                    else:
                        print(f"⚠️ Center {i} không có features hợp lệ: {center.get('name', 'Unknown')}")
                        documents.append("empty_features")  
                except Exception as e:
                    print(f"❌ Lỗi khi xử lý center {i}: {str(e)}")
                    documents.append("empty_features")
                    item_id = center.get("_id", center.get("id", f"unknown_{i}"))
                    self.item_ids.append(str(item_id))
            
            print("="*100)
            print(f"📊 Đã trích xuất features cho {valid_centers}/{len(sport_centers_data)} centers")
            
            if not documents or valid_centers == 0:
                print("❌ Không có features nào được trích xuất từ sport centers")
                return False
            
            try:
                self.vectorizer.fit(documents)
                print(f"✅ TF-IDF vectorizer đã được fit với {len(documents)} documents")
                
                tfidf_matrix = self.vectorizer.transform(documents)
                self.similarity_matrix = cosine_similarity(tfidf_matrix)
                
                print(f"📊 TF-IDF matrix shape: {tfidf_matrix.shape}")
                print(f"📊 Similarity matrix shape: {self.similarity_matrix.shape}")
                
                self.trained = True
                return True
                
            except Exception as e:
                print(f"❌ Lỗi khi fit TF-IDF vectorizer: {str(e)}")
                import traceback
                traceback.print_exc()
                return False
            
        except Exception as e:
            print(f"❌ Lỗi khi huấn luyện CB model: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

    def _log_sport_center_details(self, center, index):
        try:
            print(f"\n🏟️ SÂN THỂ THAO #{index}")
            print("-" * 80)
            
            center_id = center.get("_id", center.get("id", "N/A"))
            center_name = center.get("name", "N/A")
            print(f"📍 ID: {center_id}")
            print(f"🏷️ Tên: {center_name}")
            
            court_types = center.get("courtTypes", [])
            if court_types:
                if isinstance(court_types, list):
                    print(f"🎯 Loại sân: {', '.join(str(ct) for ct in court_types)} ({len(court_types)} loại)")
                else:
                    print(f"🎯 Loại sân: {court_types}")
            else:
                print("🎯 Loại sân: Không có thông tin")
            
            address = center.get("address", {})
            if address and isinstance(address, dict):
                addr_parts = []
                if address.get("ward"):
                    addr_parts.append(f"Phường {address['ward']}")
                if address.get("district"):
                    addr_parts.append(f"Quận {address['district']}")
                if address.get("province"):
                    addr_parts.append(f"Tỉnh {address['province']}")
                
                full_address = ", ".join(addr_parts) if addr_parts else "Không có thông tin"
                print(f"📍 Địa chỉ: {full_address}")
                
                lat = center.get("latitude", 0)
                lon = center.get("longitude", 0)
                if lat and lon:
                    print(f"🌍 Tọa độ: ({lat}, {lon})")
                else:
                    print("🌍 Tọa độ: Không có")
            else:
                print("📍 Địa chỉ: Không có thông tin")
            
            amenities = center.get("amenities", [])
            if amenities:
                if isinstance(amenities, list):
                    print(f"🎪 Tiện ích: {', '.join(str(a) for a in amenities)} ({len(amenities)} tiện ích)")
                else:
                    print(f"🎪 Tiện ích: {amenities}")
            else:
                print("🎪 Tiện ích: Không có")
            
            description = center.get("description", "")
            if description:
                desc_preview = description[:100] + "..." if len(description) > 100 else description
                print(f"📝 Mô tả: {desc_preview}")
            else:
                print("📝 Mô tả: Không có")
            
            avg_rating = center.get("avgRating", 0)
            total_bookings = center.get("totalBookings", 0)
            print(f"⭐ Rating: {avg_rating}/5")
            print(f"📊 Số booking: {total_bookings}")
            
            features = self._extract_features_for_log(center)
            print(f"🔍 TF-IDF Features: {features[:150]}{'...' if len(features) > 150 else ''}")
            
        except Exception as e:
            print(f"❌ Lỗi khi log sport center details: {e}")

    def _extract_features_for_log(self, sport_center):
        try:
            features = []
            
            if sport_center.get("name"):
                features.append(sport_center["name"])
            
            if sport_center.get("courtTypes"):
                court_types = sport_center["courtTypes"]
                if isinstance(court_types, list):
                    for ct in court_types:
                        if ct:
                            features.extend([str(ct)] * 3)  # Lặp 3 lần
                else:
                    features.extend([str(court_types)] * 3)
            
            if sport_center.get("amenities"):
                amenities = sport_center["amenities"]
                if isinstance(amenities, list):
                    features.extend([str(a) for a in amenities if a])
                else:
                    features.append(str(amenities))
            
            address = sport_center.get("address", {})
            for key in ["province", "district", "ward"]:
                if address.get(key):
                    features.append(address[key])
            
            if sport_center.get("description"):
                features.append(sport_center["description"])
            
            return " ".join(str(f).lower() for f in features if f)
            
        except Exception as e:
            return f"error_extracting_features: {e}"

    def _get_item_id(self, item):
        return item.get("id") or str(item.get("_id", ""))

    def _extract_features(self, sport_center):
        try:
            features = []
            
            if "name" in sport_center and sport_center["name"]:
                features.append(str(sport_center["name"]).strip())
            
            if "courtTypes" in sport_center:
                court_types = sport_center["courtTypes"]
                if isinstance(court_types, list):
                    for court_type in court_types:
                        if court_type and str(court_type).strip():
                            court_type_clean = str(court_type).strip().lower()
                            features.extend([court_type_clean] * 3) 
                elif isinstance(court_types, str) and court_types.strip():
                    court_type_clean = court_types.strip().lower()
                    features.extend([court_type_clean] * 3)
            
            if "amenities" in sport_center:
                amenities = sport_center["amenities"]
                if isinstance(amenities, list):
                    valid_amenities = [str(amenity).strip().lower() for amenity in amenities if amenity and str(amenity).strip()]
                    features.extend(valid_amenities)
                elif isinstance(amenities, str) and amenities.strip():
                    features.append(amenities.strip().lower())
            
            if "description" in sport_center and sport_center["description"]:
                desc = str(sport_center["description"]).strip().lower()
                if desc:
                    features.append(desc)
            
            if "address" in sport_center:
                address = sport_center["address"]
                if isinstance(address, dict):
                    for key in ["province", "district", "ward", "street"]:
                        if key in address and address[key]:
                            addr_part = str(address[key]).strip().lower()
                            if addr_part:
                                features.append(addr_part)
        
            if features:
                result = " ".join(features)
                return result
            else:
                return f"center_{sport_center.get('_id', 'unknown')}"  # Fallback
                
        except Exception as e:
            print(f"❌ Lỗi khi trích xuất features cho center {sport_center.get('name', 'Unknown')}: {str(e)}")
            return f"error_center_{sport_center.get('_id', 'unknown')}"

    def _calculate_tfidf_similarity(self, item1, item2):
        try:
            item1_idx = None
            item2_idx = None
            
            for i, item_id in enumerate(self.item_ids):
                if item_id == self._get_item_id(item1):
                    item1_idx = i
                if item_id == self._get_item_id(item2):
                    item2_idx = i
            
            if item1_idx is not None and item2_idx is not None:
                return self.similarity_matrix[item1_idx][item2_idx]
            else:
                return 0.0
                
        except Exception as e:
            print(f"❌ Lỗi khi tính TF-IDF similarity: {e}")
            return 0.0

    def _calculate_location_similarity(self, item1, item2):
        try:
            addr1 = item1.get("address", {})
            addr2 = item2.get("address", {})
            
            if not addr1 or not addr2:
                return 0.0
            
            address_similarity = 0
            address_fields = ["province", "district", "ward"]
            matching_fields = 0
            
            for field in address_fields:
                val1 = addr1.get(field, "").lower().strip()
                val2 = addr2.get(field, "").lower().strip()
                
                if val1 and val2 and val1 == val2:
                    matching_fields += 1
            
            address_similarity = matching_fields / len(address_fields)
            
            lat1 = item1.get("latitude", 0)
            lon1 = item1.get("longitude", 0)
            lat2 = item2.get("latitude", 0)
            lon2 = item2.get("longitude", 0)
            
            geo_similarity = 0
            if lat1 and lon1 and lat2 and lon2:
                distance = abs(lat1 - lat2) + abs(lon1 - lon2)
                geo_similarity = max(0, 1 - distance / 10) 
            
            return 0.7 * address_similarity + 0.3 * geo_similarity
            
        except Exception as e:
            print(f"❌ Lỗi khi tính location similarity: {e}")
            return 0.0

    def _calculate_court_type_similarity(self, item1, item2):
        try:
            court_types1 = set()
            court_types2 = set()
            
            if "courtTypes" in item1 and item1["courtTypes"]:
                if isinstance(item1["courtTypes"], list):
                    court_types1 = set(str(ct).lower().strip() for ct in item1["courtTypes"] if ct)
                elif isinstance(item1["courtTypes"], str):
                    court_types1 = {item1["courtTypes"].lower().strip()}
            
            if "courtTypes" in item2 and item2["courtTypes"]:
                if isinstance(item2["courtTypes"], list):
                    court_types2 = set(str(ct).lower().strip() for ct in item2["courtTypes"] if ct)
                elif isinstance(item2["courtTypes"], str):
                    court_types2 = {item2["courtTypes"].lower().strip()}
            
            if not court_types1 and not court_types2:
                return 0.5  
            elif not court_types1 or not court_types2:
                return 0.0 
            else:
                intersection = court_types1.intersection(court_types2)
                union = court_types1.union(court_types2)
                similarity = len(intersection) / len(union) if union else 0
                return similarity
                
        except Exception as e:
            print(f"❌ Lỗi khi tính court type similarity: {e}")
            return 0.0

    def _get_item_index(self, item_id):
        try:
            return self.item_ids.index(item_id)
        except ValueError:
            return None

    def get_similar_items(
        self, 
        item_ids: List[str], 
        n_recommendations: int = 5
    ) -> List[Tuple[str, float]]:
        try:
            if not self.trained or self.similarity_matrix is None:
                print("❌ CB model chưa được huấn luyện")
                return []
            
            print(f"🔍 Tìm items tương tự với: {item_ids}")
            print(f"📊 Available item_ids: {len(self.item_ids)}")
            
            valid_input_items = []
            for item_id in item_ids:
                if item_id in self.item_ids:
                    valid_input_items.append(item_id)
                else:
                    print(f"⚠️ Item {item_id} không có trong trained data")
            
            if not valid_input_items:
                print("❌ Không có item hợp lệ để so sánh")
                return []
            
            print(f"✅ Sử dụng {len(valid_input_items)} items hợp lệ: {valid_input_items}")
            
            improved_scores = []
            
            for target_item_id in self.item_ids:
                if target_item_id not in valid_input_items:  
                    score = self.calculate_improved_cb_score(target_item_id, valid_input_items)
                    if score > 0:
                        improved_scores.append((target_item_id, score))
            
            improved_scores.sort(key=lambda x: x[1], reverse=True)
            
            print(f"✅ Trả về {len(improved_scores[:n_recommendations])} recommendations với Court Type scoring")
            
            for i, (item_id, score) in enumerate(improved_scores[:5]):
                item_name = "Unknown"
                court_types = []
                for sc in self.sport_centers_data:
                    if self._get_item_id(sc) == item_id:
                        item_name = sc.get("name", "Unknown")
                        court_types = sc.get("courtTypes", [])
                        break
                print(f"   {i+1}. {item_name} - Score: {score:.3f} - Court Types: {court_types}")
            
            return improved_scores[:n_recommendations]
            
        except Exception as e:
            print(f"❌ Lỗi trong get_similar_items: {str(e)}")
            import traceback
            traceback.print_exc()
            return []

    def calculate_improved_cb_score(self, target_id, reference_items):
        target_info = None
        for item in self.sport_centers_data:
            if self._get_item_id(item) == target_id:
                target_info = item
                break

        if not target_info:
            return 0.0

        target_name = target_info.get("name", "Unknown")
        
        print(f"\n🧮 TÍNH CB SCORE CHO: {target_name}")
        print("=" * 60)
        
        self._log_target_info_for_cb(target_info)

        total_score = 0.0
        count = 0

        for ref_item_id in reference_items:
            if ref_item_id == target_id:
                continue  
            
            ref_info = None
            for item in self.sport_centers_data:
                if self._get_item_id(item) == ref_item_id:
                    ref_info = item
                    break
                
            if not ref_info:
                continue
            
            ref_name = ref_info.get("name", "Unknown")
            print(f"\n📊 So sánh với: {ref_name}")
            print("-" * 40)
            
            # 1. Tính Court Type similarity (40%)
            court_type_sim = self._calculate_court_type_similarity(target_info, ref_info)
            
            # 2. Tính TF-IDF similarity (30%)
            tfidf_sim = self._calculate_tfidf_similarity(target_info, ref_info)
            
            # 3. Tính location similarity (30%)
            location_sim = self._calculate_location_similarity(target_info, ref_info)
            
            # Tổng điểm với trọng số
            combined_score = 0.4 * court_type_sim + 0.3 * tfidf_sim + 0.3 * location_sim
            total_score += combined_score
            count += 1
            
            print(f"   🎯 Court Type: {court_type_sim:.3f} × 0.4 = {court_type_sim * 0.4:.3f}")
            print(f"   📄 TF-IDF: {tfidf_sim:.3f} × 0.3 = {tfidf_sim * 0.3:.3f}")
            print(f"   📍 Location: {location_sim:.3f} × 0.3 = {location_sim * 0.3:.3f}")
            print(f"   🏆 Combined: {combined_score:.3f}")

        final_score = total_score / count if count > 0 else 0.0
        
        print("=" * 60)
        print(f"🏆 FINAL CB SCORE cho '{target_name}': {final_score:.3f}")
        print(f"   📊 Tính từ {count} so sánh")
        print(f"   📈 Tổng điểm: {total_score:.3f}")
        print("=" * 60)
        
        return final_score

    def _log_target_info_for_cb(self, target_info):
        try:
            print(f"🎯 Target Info:")
            print(f"   📛 Tên: {target_info.get('name', 'N/A')}")
            print(f"   🏟️ Court Types: {target_info.get('courtTypes', [])}")
            
            address = target_info.get("address", {})
            if address:
                addr_str = f"{address.get('ward', '')}, {address.get('district', '')}, {address.get('province', '')}"
                print(f"   📍 Địa chỉ: {addr_str}")
            
            print(f"   🎪 Tiện ích: {target_info.get('amenities', [])}")
            
            features = self._extract_features_for_log(target_info)
            print(f"   🔍 Features: {features[:100]}{'...' if len(features) > 100 else ''}")
            
        except Exception as e:
            print(f"❌ Lỗi log target info: {e}")