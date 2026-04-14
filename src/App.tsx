import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ImageData {
  file: File;
  preview: string;
  croppedImage?: string;
  rotation: number;
}

interface ProcessingStatus {
  state: 'idle' | 'uploading' | 'processing' | 'completed' | 'failed';
  progress: number;
  error?: string;
  estimatedTime?: number;
}

interface RestorationResult {
  original: string;
  restored: string;
}

const MAX_FILE_SIZE = 10; // MB
const ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/jpg'];

function App() {
  // 状态管理
  const [image, setImage] = useState<ImageData | null>(null);
  const [crop, setCrop] = useState<any>({ unit: '%', width: 100, height: 100 });
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({
    state: 'idle',
    progress: 0
  });
  const [result, setResult] = useState<RestorationResult | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedResolution, setSelectedResolution] = useState('original');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const toastIdRef = useRef(0);

  // 显示提示消息
  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info') => {
    const id = toastIdRef.current++;
    setToasts(prev => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  };

  // 处理文件上传
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE * 1024 * 1024) {
      showToast(`文件大小超过${MAX_FILE_SIZE}MB限制`, 'error');
      return;
    }

    // 验证文件格式
    if (!ALLOWED_FORMATS.includes(file.type)) {
      showToast('只支持JPG、PNG格式的图片', 'error');
      return;
    }

    // 生成预览
    const reader = new FileReader();
    reader.onload = (event) => {
      setImage({
        file,
        preview: event.target?.result as string,
        rotation: 0
      });
      showToast('图片上传成功', 'success');
    };
    reader.readAsDataURL(file);
  };

  // 处理相机拍摄
  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE * 1024 * 1024) {
      showToast(`文件大小超过${MAX_FILE_SIZE}MB限制`, 'error');
      return;
    }

    // 生成预览
    const reader = new FileReader();
    reader.onload = (event) => {
      setImage({
        file,
        preview: event.target?.result as string,
        rotation: 0
      });
      showToast('照片拍摄成功', 'success');
    };
    reader.readAsDataURL(file);
  };

  // 处理拖放
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE * 1024 * 1024) {
      showToast(`文件大小超过${MAX_FILE_SIZE}MB限制`, 'error');
      return;
    }

    // 验证文件格式
    if (!ALLOWED_FORMATS.includes(file.type)) {
      showToast('只支持JPG、PNG格式的图片', 'error');
      return;
    }

    // 生成预览
    const reader = new FileReader();
    reader.onload = (event) => {
      setImage({
        file,
        preview: event.target?.result as string,
        rotation: 0
      });
      showToast('图片上传成功', 'success');
    };
    reader.readAsDataURL(file);
  };

  // 处理图片旋转
  const handleRotate = (degrees: number) => {
    if (!image) return;

    setImage(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        rotation: (prev.rotation + degrees) % 360
      };
    });
  };

  // 处理裁剪
  const handleCropChange = (newCrop: any) => {
    setCrop(newCrop);
  };

  const getCroppedImage = () => {
    if (!image || !crop.width || !crop.height) return;

    const canvas = document.createElement('canvas');
    const scaleX = image.file.width / (imageRef.current?.clientWidth || 1);
    const scaleY = image.file.height / (imageRef.current?.clientHeight || 1);
    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.drawImage(
        imageRef.current as HTMLImageElement,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width * scaleX,
        crop.height * scaleY
      );

      const croppedImageUrl = canvas.toDataURL('image/jpeg');
      setCroppedImage(croppedImageUrl);
      setIsCropModalOpen(false);
      showToast('图片裁剪成功', 'success');
    }
  };

  // 处理修复请求
  const handleRestore = async () => {
    if (!image) {
      showToast('请先上传图片', 'warning');
      return;
    }

    try {
      setProcessingStatus({
        state: 'uploading',
        progress: 0
      });

      // 模拟上传进度
      let uploadProgress = 0;
      const uploadInterval = setInterval(() => {
        uploadProgress += 10;
        setProcessingStatus(prev => ({
          ...prev,
          progress: uploadProgress
        }));
        if (uploadProgress >= 100) {
          clearInterval(uploadInterval);
        }
      }, 300);

      // 模拟API调用
      setTimeout(() => {
        setProcessingStatus({
          state: 'processing',
          progress: 0
        });

        // 模拟处理进度
        let processProgress = 0;
        const processInterval = setInterval(() => {
          processProgress += 5;
          setProcessingStatus(prev => ({
            ...prev,
            progress: processProgress,
            estimatedTime: Math.ceil((100 - processProgress) / 5) * 2
          }));
          if (processProgress >= 100) {
            clearInterval(processInterval);
            setProcessingStatus({
              state: 'completed',
              progress: 100
            });

            // 模拟修复结果
            setResult({
              original: image.preview,
              restored: image.preview // 实际项目中这里应该是API返回的修复后图片
            });

            showToast('照片修复成功', 'success');
          }
        }, 400);
      }, 3000);

      // 实际项目中这里应该调用真实的API
      /*
      const formData = new FormData();
      formData.append('image', image.file);

      const response = await axios.post('https://api.example.com/restore', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
          setProcessingStatus(prev => ({
            ...prev,
            progress
          }));
        }
      });

      setResult({
        original: image.preview,
        restored: response.data.restoredImage
      });

      setProcessingStatus({
        state: 'completed',
        progress: 100
      });

      showToast('照片修复成功', 'success');
      */

    } catch (error) {
      setProcessingStatus({
        state: 'failed',
        progress: 0,
        error: '修复过程中出现错误，请重试'
      });
      showToast('修复失败，请重试', 'error');
    }
  };

  // 处理下载
  const handleDownload = () => {
    if (!result) return;

    const link = document.createElement('a');
    link.href = result.restored;
    link.download = `restored_photo_${Date.now()}.jpg`;
    link.click();
    showToast('图片下载成功', 'success');
  };

  // 处理分享
  const handleShare = (platform: string) => {
    if (!result) return;

    // 实际项目中这里应该实现真实的分享功能
    showToast(`分享到${platform}成功`, 'success');
  };

  // 处理放大缩小
  const handleZoom = (factor: number) => {
    setZoomLevel(prev => Math.max(1, Math.min(3, prev * factor)));
  };

  // 处理拖拽
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - dragOffset.x,
      y: e.clientY - dragOffset.y
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setDragOffset({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 清理拖拽事件
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  return (
    <div className="container">
      {/* 头部 */}
      <header className="header">
        <h1>老照片修复工具</h1>
        <p>让珍贵的回忆重现光彩</p>
      </header>

      {/* 上传区域 */}
      <section className="upload-section">
        <h2>上传照片</h2>
        <div 
          className="upload-area"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <div className="upload-icon">📷</div>
          <div className="upload-text">点击或拖拽照片到此处</div>
          <div className="upload-subtext">支持JPG、PNG格式，最大{MAX_FILE_SIZE}MB</div>
          <div className="upload-actions">
            <input 
              type="file" 
              id="file-input" 
              className="file-input"
              accept="image/jpeg,image/png,image/jpg"
              onChange={handleFileUpload}
            />
            <label htmlFor="file-input" className="btn btn-primary">
              选择照片
            </label>
            <div className="camera-button btn btn-secondary">
              <span>拍摄照片</span>
              <input 
                type="file" 
                accept="image/*" 
                capture="camera"
                onChange={handleCameraCapture}
              />
            </div>
          </div>
        </div>

        {/* 预览区域 */}
        {image && (
          <div className="preview-section">
            <h3>预览</h3>
            <div className="preview-container">
              <img 
                src={image.preview} 
                alt="预览" 
                className="preview-image"
                style={{ transform: `rotate(${image.rotation}deg)` }}
              />
              <div className="edit-controls">
                <button 
                  className="edit-btn"
                  onClick={() => setIsCropModalOpen(true)}
                >
                  ✂️
                </button>
                <button 
                  className="edit-btn"
                  onClick={() => handleRotate(90)}
                >
                  🔄
                </button>
                <button 
                  className="edit-btn"
                  onClick={() => setImage(null)}
                >
                  🗑️
                </button>
              </div>
            </div>
            <div style={{ marginTop: '20px', textAlign: 'center' }}>
              <button 
                className="btn btn-primary"
                onClick={handleRestore}
                disabled={processingStatus.state === 'uploading' || processingStatus.state === 'processing'}
              >
                {processingStatus.state === 'uploading' || processingStatus.state === 'processing' ? (
                  <>
                    <div className="loading-spinner" style={{ display: 'inline-block', marginRight: '10px' }}></div>
                    处理中...
                  </>
                ) : (
                  '开始修复'
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 处理进度 */}
      {processingStatus.state !== 'idle' && (
        <section className="progress-section">
          <div className="progress-header">
            <h2>处理进度</h2>
            <span className={`status-badge status-${processingStatus.state}`}>
              {processingStatus.state === 'uploading' && '上传中'}
              {processingStatus.state === 'processing' && '处理中'}
              {processingStatus.state === 'completed' && '已完成'}
              {processingStatus.state === 'failed' && '处理失败'}
            </span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${processingStatus.progress}%` }}
            ></div>
          </div>
          <div className="progress-info">
            <span>进度: {processingStatus.progress}%</span>
            {processingStatus.estimatedTime && (
              <span>预计剩余时间: {processingStatus.estimatedTime}秒</span>
            )}
          </div>
          {processingStatus.error && (
            <div className="error-message">
              <h3>错误</h3>
              <p>{processingStatus.error}</p>
              <button 
                className="btn btn-primary"
                onClick={handleRestore}
              >
                重试
              </button>
            </div>
          )}
        </section>
      )}

      {/* 修复结果 */}
      {result && (
        <section className="result-section">
          <div className="result-header">
            <h2>修复结果</h2>
            <p>对比修复前后的效果</p>
          </div>
          <div className="result-comparison">
            <div className="result-item">
              <h3>修复前</h3>
              <div className="result-image-container">
                <img 
                  src={result.original} 
                  alt="修复前" 
                  className="result-image"
                  style={{
                    transform: `scale(${zoomLevel}) translate(${dragOffset.x}px, ${dragOffset.y}px)`,
                    cursor: isDragging ? 'grabbing' : 'grab'
                  }}
                  onMouseDown={handleMouseDown}
                />
                <div className="zoom-controls">
                  <button 
                    className="zoom-btn"
                    onClick={() => handleZoom(0.8)}
                  >
                    -
                  </button>
                  <button 
                    className="zoom-btn"
                    onClick={() => handleZoom(1.2)}
                  >
                    +
                  </button>
                  <button 
                    className="zoom-btn"
                    onClick={() => {
                      setZoomLevel(1);
                      setDragOffset({ x: 0, y: 0 });
                    }}
                  >
                    1:1
                  </button>
                </div>
              </div>
            </div>
            <div className="result-item">
              <h3>修复后</h3>
              <div className="result-image-container">
                <img 
                  src={result.restored} 
                  alt="修复后" 
                  className="result-image"
                  style={{
                    transform: `scale(${zoomLevel}) translate(${dragOffset.x}px, ${dragOffset.y}px)`,
                    cursor: isDragging ? 'grabbing' : 'grab'
                  }}
                  onMouseDown={handleMouseDown}
                />
                <div className="zoom-controls">
                  <button 
                    className="zoom-btn"
                    onClick={() => handleZoom(0.8)}
                  >
                    -
                  </button>
                  <button 
                    className="zoom-btn"
                    onClick={() => handleZoom(1.2)}
                  >
                    +
                  </button>
                  <button 
                    className="zoom-btn"
                    onClick={() => {
                      setZoomLevel(1);
                      setDragOffset({ x: 0, y: 0 });
                    }}
                  >
                    1:1
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="download-options">
            <button 
              className={`download-option ${selectedResolution === 'original' ? 'active' : ''}`}
              onClick={() => setSelectedResolution('original')}
            >
              原始分辨率
            </button>
            <button 
              className={`download-option ${selectedResolution === 'hd' ? 'active' : ''}`}
              onClick={() => setSelectedResolution('hd')}
            >
              HD (1920×1080)
            </button>
            <button 
              className={`download-option ${selectedResolution === 'sd' ? 'active' : ''}`}
              onClick={() => setSelectedResolution('sd')}
            >
              SD (1280×720)
            </button>
          </div>
          <div className="result-actions">
            <button 
              className="btn btn-success"
              onClick={handleDownload}
            >
              下载修复结果
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => setResult(null)}
            >
              上传新照片
            </button>
          </div>
          <div className="share-buttons">
            <button 
              className="share-btn facebook"
              onClick={() => handleShare('Facebook')}
            >
              📘 Facebook
            </button>
            <button 
              className="share-btn twitter"
              onClick={() => handleShare('Twitter')}
            >
              🐦 Twitter
            </button>
            <button 
              className="share-btn wechat"
              onClick={() => handleShare('微信')}
            >
              💬 微信
            </button>
          </div>
        </section>
      )}

      {/* 裁剪模态框 */}
      {isCropModalOpen && image && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2>裁剪照片</h2>
              <button 
                className="modal-close"
                onClick={() => setIsCropModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="image-crop-container">
                <ReactCrop
                  src={image.preview}
                  crop={crop}
                  onChange={handleCropChange}
                  ref={imageRef as any}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setIsCropModalOpen(false)}
              >
                取消
              </button>
              <button 
                className="btn btn-primary"
                onClick={getCroppedImage}
              >
                确认裁剪
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 提示消息 */}
      {toasts.map(toast => (
        <div 
          key={toast.id} 
          className={`toast toast-${toast.type}`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}

export default App;