// 图片处理工具函数

/**
 * 压缩图片
 * @param file 原始图片文件
 * @param maxWidth 最大宽度
 * @param quality 压缩质量 (0-1)
 * @returns 压缩后的图片文件
 */
export const compressImage = (file: File, maxWidth: number = 1920, quality: number = 0.8): Promise<File> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      const { width, height } = img;
      const aspectRatio = width / height;
      
      let newWidth = width;
      let newHeight = height;

      if (width > maxWidth) {
        newWidth = maxWidth;
        newHeight = maxWidth / aspectRatio;
      }

      canvas.width = newWidth;
      canvas.height = newHeight;

      // 绘制图片
      ctx?.drawImage(img, 0, 0, newWidth, newHeight);

      // 转换为Blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now()
            });
            resolve(compressedFile);
          } else {
            reject(new Error('压缩图片失败'));
          }
        },
        file.type,
        quality
      );
    };

    img.onerror = () => {
      reject(new Error('图片加载失败'));
    };

    img.src = URL.createObjectURL(file);
  });
};

/**
 * 旋转图片
 * @param file 原始图片文件
 * @param degrees 旋转角度
 * @returns 旋转后的图片文件
 */
export const rotateImage = (file: File, degrees: number): Promise<File> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      const { width, height } = img;
      
      // 根据旋转角度调整画布大小
      if ([90, 270].includes(degrees % 360)) {
        canvas.width = height;
        canvas.height = width;
      } else {
        canvas.width = width;
        canvas.height = height;
      }

      // 旋转画布
      ctx?.translate(canvas.width / 2, canvas.height / 2);
      ctx?.rotate((degrees * Math.PI) / 180);
      ctx?.translate(-width / 2, -height / 2);

      // 绘制图片
      ctx?.drawImage(img, 0, 0);

      // 转换为Blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const rotatedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now()
            });
            resolve(rotatedFile);
          } else {
            reject(new Error('旋转图片失败'));
          }
        },
        file.type
      );
    };

    img.onerror = () => {
      reject(new Error('图片加载失败'));
    };

    img.src = URL.createObjectURL(file);
  });
};

/**
 * 裁剪图片
 * @param file 原始图片文件
 * @param crop 裁剪参数
 * @returns 裁剪后的图片文件
 */
export const cropImage = (file: File, crop: { x: number; y: number; width: number; height: number }): Promise<File> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      const { width, height } = img;
      
      // 计算实际裁剪尺寸
      const scaleX = width / img.width;
      const scaleY = height / img.height;
      
      canvas.width = crop.width * scaleX;
      canvas.height = crop.height * scaleY;

      // 绘制裁剪后的图片
      ctx?.drawImage(
        img,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width * scaleX,
        crop.height * scaleY
      );

      // 转换为Blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const croppedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now()
            });
            resolve(croppedFile);
          } else {
            reject(new Error('裁剪图片失败'));
          }
        },
        file.type
      );
    };

    img.onerror = () => {
      reject(new Error('图片加载失败'));
    };

    img.src = URL.createObjectURL(file);
  });
};

/**
 * 将DataURL转换为File对象
 * @param dataUrl DataURL字符串
 * @param filename 文件名
 * @returns File对象
 */
export const dataUrlToFile = (dataUrl: string, filename: string): File => {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);

  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }

  return new File([u8arr], filename, { type: mime });
};

/**
 * 验证图片文件
 * @param file 图片文件
 * @param maxSize 最大文件大小（MB）
 * @param allowedTypes 允许的文件类型
 * @returns 验证结果
 */
export const validateImageFile = (file: File, maxSize: number = 10, allowedTypes: string[] = ['image/jpeg', 'image/png', 'image/jpg']): { valid: boolean; error?: string } => {
  // 验证文件大小
  if (file.size > maxSize * 1024 * 1024) {
    return { valid: false, error: `文件大小超过${maxSize}MB限制` };
  }

  // 验证文件类型
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: '只支持JPG、PNG格式的图片' };
  }

  return { valid: true };
};