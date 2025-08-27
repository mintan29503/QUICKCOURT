import threading
import time
from datetime import datetime
import requests

class EventQueueManager:
    def __init__(self, batch_interval=60, max_queue_size=500, api_url=None):

        self.queue_count = 0
        self.batch_interval = batch_interval 
        self.max_queue_size = max_queue_size  
        self.last_process_time = time.time()
        self.queue_lock = threading.Lock()
        self.processing = False
        self.api_url = api_url or "http://localhost:8000"
        
        self._start_queue_processor()
    
    def add_event_to_queue(self):
        with self.queue_lock:
            self.queue_count += 1
            queue_size = self.queue_count
            
            if queue_size >= self.max_queue_size:
                self._trigger_processing()
        
        return {"queued": True, "queue_size": self.queue_count}
    
    def _start_queue_processor(self):
        def queue_monitor():
            while True:
                current_time = time.time()
                should_process = False
                
                with self.queue_lock:
                    if (self.queue_count > 0 and 
                        current_time - self.last_process_time >= self.batch_interval):
                        should_process = True
                
                if should_process:
                    self._trigger_processing()
                    
                time.sleep(5)
        
        monitor_thread = threading.Thread(target=queue_monitor, daemon=True)
        monitor_thread.start()
    
    def _trigger_processing(self):
        if not self.processing:
            processing_thread = threading.Thread(target=self._process_queue)
            processing_thread.start()
    
    def _process_queue(self):
        try:
            self.processing = True
            
            with self.queue_lock:
                queue_size = self.queue_count
                self.queue_count = 0
                self.last_process_time = time.time()
            
            print(f"🔄 Đang gọi API huấn luyện mô hình (kích hoạt bởi {queue_size} sự kiện)...")
            
            try:
                response = requests.post(f"{self.api_url}/train")
                if response.status_code == 200:
                    print(f"✅ Đã gọi API huấn luyện mô hình thành công: {response.json()}")
                else:
                    print(f"❌ Lỗi khi gọi API huấn luyện mô hình: {response.status_code} - {response.text}")
            except Exception as api_error:
                print(f"❌ Lỗi khi gọi API huấn luyện mô hình: {str(api_error)}")
                
        except Exception as e:
            print(f"❌ Lỗi khi xử lý hàng đợi: {str(e)}")
        finally:
            self.processing = False