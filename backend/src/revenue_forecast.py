import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from datetime import datetime, timedelta
import joblib

class RevenueForecastModel:
    def __init__(self):
        self.model = LinearRegression()
        self.features = ['day_number', 'weekday_number', 'day_in_month', 
                         'prev_week_revenue', 'serviceAmount']
        self.target = 'totalAmount'
        
    def prepare_data(self, df):
        required_cols = self.features + [self.target]
        for col in required_cols:
            if col not in df.columns:
                raise ValueError(f"Thiếu cột {col} trong dữ liệu đầu vào")
                
        df = df.copy()
        for col in required_cols:
            if df[col].isnull().any():
                if col == 'prev_week_revenue':
                    df[col] = df[col].fillna(df[col].mean())
                else:
                    df = df.dropna(subset=[col])
                    
        return df
        
    def train(self, df):
        df = self.prepare_data(df)
        
        X = df[self.features]
        y = df[self.target]
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        self.model.fit(X_train, y_train)
        
        y_pred = self.model.predict(X_test)
        mse = mean_squared_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        print(f"Kết quả đánh giá mô hình:")
        print(f"Mean Squared Error: {mse:.2f}")
        print(f"R² Score: {r2:.4f}")
        
        feature_importance = pd.DataFrame({
            'Feature': self.features,
            'Coefficient': self.model.coef_
        }).sort_values('Coefficient', ascending=False)
        
        print("\nTrọng số các biến trong mô hình:")
        print(feature_importance)
        
        return {
            'mse': mse,
            'r2': r2,
            'feature_importance': feature_importance
        }
        
    def save_model(self, path="revenue_forecast_model.joblib"):
        joblib.dump(self.model, path)
        print(f"Đã lưu mô hình vào {path}")
        
    def load_model(self, path="revenue_forecast_model.joblib"):
        self.model = joblib.load(path)
        print(f"Đã tải mô hình từ {path}")
        
    def forecast_next_7_days(self, latest_data, start_date=None):
        """Dự đoán doanh thu cho 7 ngày tiếp theo
        
        Args:
            latest_data: DataFrame chứa dữ liệu gần nhất (ít nhất 7 ngày)
            start_date: Ngày bắt đầu dự đoán (mặc định là ngày sau ngày cuối cùng của latest_data)
            
        Returns:
            DataFrame chứa kết quả dự đoán 7 ngày tiếp theo
        """
        # Đảm bảo có đủ dữ liệu lịch sử
        if len(latest_data) < 7:
            raise ValueError("Cần ít nhất 7 ngày dữ liệu gần nhất để dự đoán")
            
        # Sắp xếp dữ liệu theo ngày
        latest_data = latest_data.sort_values('day_number').reset_index(drop=True)
        
        # Xác định ngày bắt đầu dự đoán
        if start_date is None:
            # Mặc định là ngày sau ngày cuối cùng trong dữ liệu
            last_day = latest_data['day_number'].max()
            start_day = last_day + 1
        else:
            # Chuyển đổi start_date thành day_number
            start_day = latest_data['day_number'].max() + 1
        
        # Tạo dữ liệu dự đoán cho 7 ngày tiếp theo
        forecast_data = []
        
        for i in range(7):
            day = start_day + i
            
            # Tính ngày trong tuần (0 = Chủ nhật, ..., 6 = Thứ 7)
            # Giả sử ngày cuối cùng trong dữ liệu có weekday_number đã biết
            last_weekday = latest_data.iloc[-1]['weekday_number']
            forecast_weekday = (last_weekday + i + 1) % 7
            
            # Tính ngày trong tháng (1-31)
            # Giả sử chúng ta có ngày thật từ tập dữ liệu
            if 'date' in latest_data.columns:
                last_date = pd.to_datetime(latest_data.iloc[-1]['date'])
                forecast_date = last_date + timedelta(days=i+1)
                day_in_month = forecast_date.day
            else:
                # Nếu không có cột date, lấy ngày trong tháng từ dữ liệu cuối
                # và tăng dần, xử lý tràn sang tháng mới
                last_day_in_month = latest_data.iloc[-1]['day_in_month']
                # Ước tính thô số ngày trong tháng là 30
                day_in_month = (last_day_in_month + i + 1) % 30
                if day_in_month == 0:
                    day_in_month = 30
            
            # Tính doanh thu tuần trước (lấy từ dữ liệu cách đây 7 ngày)
            # Tìm dữ liệu của ngày có cùng thứ trong tuần trước
            prev_week_idx = latest_data[latest_data['weekday_number'] == forecast_weekday].index
            
            if len(prev_week_idx) > 0:
                # Nếu có dữ liệu của ngày có cùng thứ trong tuần trước
                prev_week_revenue = latest_data.loc[prev_week_idx[-1], 'totalAmount']
            else:
                # Nếu không có, dùng giá trị trung bình
                prev_week_revenue = latest_data['totalAmount'].mean()
            
            # Ước tính doanh thu dịch vụ (có thể dựa vào tỷ lệ trung bình so với totalAmount)
            avg_service_ratio = latest_data['serviceAmount'].sum() / latest_data['totalAmount'].sum()
            
            # Tạo dữ liệu dự đoán cho ngày này
            row = {
                'day_number': day,
                'weekday_number': forecast_weekday,
                'day_in_month': day_in_month,
                'prev_week_revenue': prev_week_revenue,
                # Ước tính serviceAmount ban đầu bằng 0, sẽ cập nhật sau khi dự đoán totalAmount
                'serviceAmount': 0
            }
            
            # Dự đoán totalAmount (chưa kể serviceAmount, sẽ cập nhật sau)
            X_pred = pd.DataFrame([row])[self.features]
            total_amount = self.model.predict(X_pred)[0]
            
            # Cập nhật serviceAmount dựa trên tỷ lệ trung bình
            service_amount = total_amount * avg_service_ratio
            row['serviceAmount'] = service_amount
            
            # Dự đoán lại với serviceAmount đã cập nhật
            X_pred = pd.DataFrame([row])[self.features]
            total_amount = self.model.predict(X_pred)[0]
            
            # Cập nhật kết quả cuối cùng
            row['predicted_totalAmount'] = max(0, total_amount)  # Đảm bảo không âm
            
            # Thêm ngày thực tế vào kết quả nếu có
            if 'date' in latest_data.columns:
                row['date'] = forecast_date
            
            forecast_data.append(row)
        
        # Chuyển kết quả thành DataFrame
        forecast_df = pd.DataFrame(forecast_data)
        return forecast_df
    
    def visualize_forecast(self, historical_data, forecast_data, date_column='date'):
        """Vẽ biểu đồ dự đoán cùng với dữ liệu lịch sử
        
        Args:
            historical_data: DataFrame chứa dữ liệu lịch sử
            forecast_data: DataFrame chứa dữ liệu dự đoán từ hàm forecast_next_7_days
            date_column: Tên cột chứa thông tin ngày tháng
        """
        plt.figure(figsize=(12, 6))
        
        # Xác định cột chứa doanh thu thực tế và dự đoán
        actual_col = self.target
        pred_col = 'predicted_totalAmount'
        
        # Kiểm tra xem có cột ngày không
        has_dates = date_column in historical_data.columns and date_column in forecast_data.columns
        
        if has_dates:
            # Vẽ dữ liệu lịch sử với ngày thực
            plt.plot(historical_data[date_column], historical_data[actual_col], 
                     marker='o', linestyle='-', color='blue', label='Doanh thu thực tế')
            
            # Vẽ dữ liệu dự đoán
            plt.plot(forecast_data[date_column], forecast_data[pred_col], 
                     marker='o', linestyle='--', color='red', label='Doanh thu dự đoán')
        else:
            # Vẽ dữ liệu lịch sử với day_number
            plt.plot(historical_data['day_number'], historical_data[actual_col], 
                     marker='o', linestyle='-', color='blue', label='Doanh thu thực tế')
            
            # Vẽ dữ liệu dự đoán
            plt.plot(forecast_data['day_number'], forecast_data[pred_col], 
                     marker='o', linestyle='--', color='red', label='Doanh thu dự đoán')
        
        plt.title('Dự đoán doanh thu 7 ngày tới')
        plt.xlabel('Ngày' if has_dates else 'Số thứ tự ngày')
        plt.ylabel('Doanh thu')
        plt.grid(True, alpha=0.3)
        plt.legend()
        
        # Nếu có ngày thật, xoay nhãn trục x để dễ đọc
        if has_dates:
            plt.xticks(rotation=45)
            
        plt.tight_layout()
        plt.show()
        
        # Vẽ biểu đồ so sánh doanh thu theo ngày trong tuần
        plt.figure(figsize=(10, 5))
        
        # Tính doanh thu trung bình theo ngày trong tuần từ dữ liệu lịch sử
        weekday_avg = historical_data.groupby('weekday_number')[actual_col].mean()
        
        # Tính doanh thu dự đoán theo ngày trong tuần
        forecast_weekday_avg = forecast_data.groupby('weekday_number')[pred_col].mean()
        
        # Tạo labels cho ngày trong tuần
        weekday_labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
        
        # Vẽ biểu đồ cột
        ax = plt.subplot(111)
        x = np.arange(len(weekday_labels))
        width = 0.35
        
        bars1 = ax.bar(x - width/2, weekday_avg, width, label='TB thực tế')
        bars2 = ax.bar(x + width/2, forecast_weekday_avg, width, label='TB dự đoán')
        
        ax.set_title('Doanh thu trung bình theo ngày trong tuần')
        ax.set_xlabel('Ngày trong tuần')
        ax.set_ylabel('Doanh thu')
        ax.set_xticks(x)
        ax.set_xticklabels(weekday_labels)
        ax.legend()
        
        plt.tight_layout()
        plt.show()


# Sử dụng mô hình
# --------------------
# Ví dụ dữ liệu mẫu
def create_sample_data(num_days=30):
    """Tạo dữ liệu mẫu để demo mô hình"""
    np.random.seed(42)  # Để kết quả có thể tái tạo lại
    
    # Tạo dãy ngày bắt đầu từ 30 ngày trước
    end_date = datetime.now().date()
    start_date = end_date - timedelta(days=num_days)
    date_range = pd.date_range(start=start_date, end=end_date)
    
    # Tạo DataFrame
    df = pd.DataFrame({
        'date': date_range,
        'day_number': range(1, num_days + 2),
        'weekday_number': [d.weekday() if d.weekday() < 6 else 0 for d in date_range],  # 0=CN trong Python là 6
        'day_in_month': [d.day for d in date_range],
    })
    
    # Tạo totalAmount với quy luật:
    # - Cao hơn vào cuối tuần (thứ 6, 7, CN)
    # - Tăng nhẹ vào đầu tháng và giữa tháng
    # - Có xu hướng tăng dần theo thời gian
    base_revenue = 5000000  # 5 triệu VND
    weekend_factor = 1.5  # Doanh thu cuối tuần cao hơn 50%
    day_in_month_factor = 0.1  # Ảnh hưởng của ngày trong tháng
    trend_factor = 0.01  # Xu hướng tăng 1% mỗi ngày
    
    revenues = []
    for idx, row in df.iterrows():
        # Hiệu ứng ngày trong tuần
        weekday = row['weekday_number']
        if weekday >= 4:  # Thứ 6, 7, CN
            weekday_effect = base_revenue * weekend_factor
        else:
            weekday_effect = base_revenue
            
        # Hiệu ứng ngày trong tháng
        day = row['day_in_month']
        if day <= 5 or (day >= 15 and day <= 20):
            month_effect = base_revenue * day_in_month_factor
        else:
            month_effect = 0
            
        # Hiệu ứng xu hướng thời gian
        trend_effect = base_revenue * trend_factor * row['day_number']
        
        # Yếu tố ngẫu nhiên
        random_effect = np.random.normal(0, base_revenue * 0.1)
        
        # Tổng hợp
        revenue = weekday_effect + month_effect + trend_effect + random_effect
        revenues.append(max(revenue, base_revenue * 0.5))  # Đảm bảo không quá thấp
    
    df['totalAmount'] = revenues
    
    # Tạo serviceAmount bằng 15-25% của totalAmount
    service_ratios = np.random.uniform(0.15, 0.25, len(df))
    df['serviceAmount'] = df['totalAmount'] * service_ratios
    
    # Tạo prev_week_revenue (doanh thu của cùng ngày tuần trước)
    df['prev_week_revenue'] = df['totalAmount'].shift(7)
    df['prev_week_revenue'] = df['prev_week_revenue'].fillna(df['totalAmount'].mean())
    
    return df

# Demo sử dụng mô hình
if __name__ == "__main__":
    # Tạo dữ liệu mẫu
    sample_data = create_sample_data(num_days=60)
    print("Dữ liệu mẫu:")
    print(sample_data.head())
    
    # Khởi tạo và huấn luyện mô hình
    model = RevenueForecastModel()
    results = model.train(sample_data)
    
    # Dự đoán 7 ngày tiếp theo
    forecast = model.forecast_next_7_days(sample_data.tail(30))
    print("\nDự đoán doanh thu 7 ngày tới:")
    print(forecast[['day_number', 'weekday_number', 'predicted_totalAmount']])
    
    # Vẽ biểu đồ
    model.visualize_forecast(sample_data, forecast, 'date')
    
    # Lưu mô hình
    model.save_model()