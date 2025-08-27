import asyncio
from datetime import datetime, timedelta
import os
import time
import requests
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from dotenv import load_dotenv
from recommendation.hybrid import HybridRecommender
from recommendation.data_processor import DataProcessor

# Load environment variables
load_dotenv()

# API URL
API_URL = os.getenv("API_URL", "http://localhost:8000")

# Khởi tạo global objects
data_processor = DataProcessor()
recommender = HybridRecommender()
LAST_FULL_TRAINING = datetime.now()
FULL_TRAINING_INTERVAL = timedelta(hours=4)  # Chạy full training mỗi 4 giờ

def train_model():
    """Gọi API để huấn luyện lại model"""
    try:
        print(f"🕐 [{datetime.now()}] Bắt đầu gọi API huấn luyện mô hình...")
        response = requests.post(f"{API_URL}/train")
        print(f"✅ [{datetime.now()}] Model training triggered: {response.json()}")
    except Exception as e:
        print(f"❌ [{datetime.now()}] Error triggering model training: {e}")

async def scheduled_training():
    """Chạy cập nhật định kỳ toàn hệ thống"""
    global LAST_FULL_TRAINING
    
    while True:
        now = datetime.now()
        if now - LAST_FULL_TRAINING >= FULL_TRAINING_INTERVAL:
            print("\n" + "="*80)
            print(f"ĐANG THỰC HIỆN CẬP NHẬT ĐỊNH KỲ TOÀN HỆ THỐNG ({now.strftime('%Y-%m-%d %H:%M:%S')})")
            print("="*80)
            
            # Train model
            data_processor.get_all_data(force_refresh=True)
            data_processor.repair_booking_data()
            
            start_time = datetime.now()
            if recommender.train():
                training_time = (datetime.now() - start_time).total_seconds()
                print(f"✅ Huấn luyện hoàn tất trong {training_time:.2f}s")
                LAST_FULL_TRAINING = now
            else:
                print("❌ Huấn luyện mô hình thất bại")
        
        # Đợi 5 phút trước khi kiểm tra lại
        await asyncio.sleep(300)

def run_scheduler():
    """Khởi tạo và chạy scheduler"""
    scheduler = BackgroundScheduler()
    
    # Huấn luyện lại model vào lúc 1 giờ sáng mỗi ngày
    scheduler.add_job(
        train_model,
        CronTrigger(hour=1, minute=0),
        id="train_model_daily",
        replace_existing=True,
        misfire_grace_time=3600  # Cho phép chạy muộn tối đa 1 giờ nếu máy chủ bị tắt
    )
    
    # Thêm log khi scheduler chạy
    print(f"🚀 [{datetime.now()}] Scheduler started - Model will be trained at 1:00 AM daily")
    
    scheduler.start()
    
    try:
        # Giữ script chạy
        while True:
            time.sleep(60)
    except (KeyboardInterrupt, SystemExit):
        scheduler.shutdown()
        print(f"🛑 [{datetime.now()}] Scheduler stopped")

async def start_scheduled_tasks():
    """Khởi chạy tất cả các tác vụ định kỳ"""
    await scheduled_training()

if __name__ == "__main__":
    print("Starting scheduled tasks...")
    asyncio.run(start_scheduled_tasks())
    run_scheduler()