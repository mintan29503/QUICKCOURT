import numpy as np
from implicit.als import AlternatingLeastSquares
from typing import Dict, List, Tuple, Any

class CollaborativeFiltering:
    def __init__(self):
        self.model = AlternatingLeastSquares(factors=30)
        self.trained = False
        
    def train(self, interactions: np.ndarray, epochs: int = 30) -> bool:
        try:
            if interactions.shape[0] == 0 or interactions.shape[1] == 0:
                print("Không có dữ liệu interaction để huấn luyện model")
                return False
                
            from scipy.sparse import csr_matrix
            sparse_interactions = csr_matrix(interactions)
            
            self.model.fit(sparse_interactions.T, show_progress=True)
            self.trained = True
            return True
            
        except Exception as e:
            print(f"❌ Lỗi khi huấn luyện CF model: {str(e)}")
            self.trained = False
            return False
        
    def predict(
        self, 
        user_id: str, 
        user_map: Dict[str, int], 
        item_map: Dict[str, int], 
        n_recommendations: int = 5,
        interaction_matrix=None
    ) -> List[Tuple[str, float]]:
        if not self.trained:
            print("Model chưa được huấn luyện")
            return []
            
        if user_id not in user_map:
            print(f"User ID {user_id} không tồn tại trong dữ liệu huấn luyện")
            return []
            
        user_idx = user_map[user_id]
        
        item_idx_to_id = {idx: item_id for item_id, idx in item_map.items()}
        
        try:
            from scipy.sparse import csr_matrix
            n_items = max(item_map.values()) + 1
            
            if interaction_matrix is not None and user_idx < interaction_matrix.shape[0]:
                if hasattr(interaction_matrix, 'tocsr'):
                    interaction_matrix_csr = interaction_matrix.tocsr()
                else:
                    interaction_matrix_csr = csr_matrix(interaction_matrix)
                
                user_items = interaction_matrix_csr[user_idx:user_idx+1]
                
                print(f"User items format: {type(user_items)}")
                print(f"Is CSR: {hasattr(user_items, 'tocsr')}")
            else:
                user_items = csr_matrix((1, n_items))
            
            if not isinstance(user_items, type(csr_matrix((1,1)))):
                print("Converting user_items to CSR format")
                user_items = csr_matrix(user_items)
            
            recommendations = self.model.recommend(
                userid=0, 
                user_items=user_items,
                N=n_recommendations * 2,
                filter_already_liked_items=True
            )
            
            print(f"Recommendations format: {type(recommendations)}")
            if isinstance(recommendations, tuple):
                print(f"Recommendations tuple length: {len(recommendations)}")

            result = []

            if isinstance(recommendations, tuple) and len(recommendations) == 2:
                item_indices, scores = recommendations
                print(f"Item indices type: {type(item_indices)}, Scores type: {type(scores)}")
                
                for i in range(len(item_indices)):
                    item_idx = item_indices[i]
                    score = scores[i]
                    
                    if item_idx in item_idx_to_id:
                        result.append((item_idx_to_id[item_idx], float(score)))
            elif isinstance(recommendations, list) or isinstance(recommendations, np.ndarray):
                for rec in recommendations:
                    if isinstance(rec, tuple) and len(rec) >= 2:
                        item_idx, score = rec[0], rec[1]
                    elif isinstance(rec, np.ndarray) and len(rec) >= 2:
                        item_idx, score = rec[0], rec[1]
                    else:
                        print(f"Unexpected recommendation format: {type(rec)}, value: {rec}")
                        continue
                    
                    if item_idx in item_idx_to_id:
                        result.append((item_idx_to_id[item_idx], float(score)))
            else:
                print(f"Unexpected recommendations format: {type(recommendations)}")
            
            return result
        except Exception as e:
            print(f"Lỗi khi tạo gợi ý cho user {user_id}: {str(e)}")
            import traceback
            traceback.print_exc()
            return []
        
    def predict_score(self, user_id: str, item_id: str) -> float:
        if not self.trained or not hasattr(self, 'model'):
            return 0.0
        
        try:
            user_embedding = self.model.user_embeddings[self.user_map.get(user_id, 0)]
            item_embedding = self.model.item_embeddings[self.item_map.get(item_id, 0)]
            
            score = float(np.dot(user_embedding, item_embedding))
            return max(0, score) 
        except:
            return 0.0