// DOM 元素
const urlInput = document.getElementById('url-input');
const generateBtn = document.getElementById('generate-btn');
const errorMessage = document.getElementById('error-message');
const outputSection = document.getElementById('output-section');
const qrcodeCanvas = document.getElementById('qrcode-canvas');
const downloadBtn = document.getElementById('download-btn');
const copyBtn = document.getElementById('copy-btn');
const originalUrlSpan = document.getElementById('original-url');

// 全域變數
let currentUrl = '';

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 檢查 QRCode 函式庫是否已載入
    setTimeout(function() {
        if (typeof QRCode === 'undefined') {
            console.warn('QRCode 函式庫尚未載入，等待載入...');
            // 等待更長時間再檢查
            setTimeout(function() {
                if (typeof QRCode === 'undefined') {
                    showError('QRCode 函式庫載入失敗，請重新整理頁面');
                }
            }, 3000);
        } else {
            console.log('QRCode 函式庫已成功載入');
        }
    }, 1000);
    
    // 綁定事件監聽器
    generateBtn.addEventListener('click', generateQRCode);
    urlInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            generateQRCode();
        }
    });
    downloadBtn.addEventListener('click', downloadQRCode);
    copyBtn.addEventListener('click', copyToClipboard);
    
    // 輸入驗證
    urlInput.addEventListener('input', validateUrl);
    
    // 載入時聚焦到輸入框
    urlInput.focus();
});

// URL 驗證
function validateUrl() {
    const url = urlInput.value.trim();
    const urlPattern = /^https?:\/\/.+/;
    
    if (url && !urlPattern.test(url)) {
        showError('請輸入有效的網址（需要包含 http:// 或 https://）');
        return false;
    } else {
        hideError();
        return true;
    }
}

// 生成 QR Code
async function generateQRCode() {
    const url = urlInput.value.trim();
    
    // 驗證輸入
    if (!url) {
        showError('請輸入網址');
        urlInput.focus();
        return;
    }
    
    if (!validateUrl()) {
        urlInput.focus();
        return;
    }
    
    // 顯示載入狀態
    setLoadingState(true);
    
    try {
        // 檢查 QRCode 函式庫是否已載入
        if (typeof QRCode === 'undefined') {
            throw new Error('QRCode 函式庫未載入');
        }
        
        // 清空 canvas
        const ctx = qrcodeCanvas.getContext('2d');
        ctx.clearRect(0, 0, qrcodeCanvas.width, qrcodeCanvas.height);
        
        // 生成 QR Code
        await QRCode.toCanvas(qrcodeCanvas, url, {
            width: 300,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            },
            errorCorrectionLevel: 'M'
        });
        
        // 儲存當前 URL
        currentUrl = url;
        
        // 顯示結果
        originalUrlSpan.textContent = url;
        outputSection.style.display = 'block';
        
        // 滾動到結果區域
        outputSection.scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        
        hideError();
        
    } catch (error) {
        console.error('生成 QR Code 時發生錯誤:', error);
        
        // 根據錯誤類型提供不同的錯誤訊息
        let errorMsg = '生成 QR Code 時發生錯誤，請重試';
        
        if (error.message.includes('QRCode 函式庫未載入')) {
            errorMsg = 'QRCode 函式庫載入失敗，請重新整理頁面';
        } else if (error.message.includes('Invalid data')) {
            errorMsg = '無效的網址格式，請檢查輸入的網址';
        } else if (error.message.includes('Canvas')) {
            errorMsg = 'Canvas 渲染錯誤，請重新整理頁面';
        }
        
        showError(errorMsg);
    } finally {
        setLoadingState(false);
    }
}

// 下載 QR Code
function downloadQRCode() {
    if (!currentUrl) {
        showError('沒有可下載的 QR Code');
        return;
    }
    
    try {
        // 創建下載連結
        const link = document.createElement('a');
        link.download = `qrcode-${new Date().getTime()}.png`;
        link.href = qrcodeCanvas.toDataURL('image/png');
        
        // 觸發下載
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // 顯示成功訊息
        showTemporaryMessage('QR Code 已下載！', 'success');
        
    } catch (error) {
        console.error('下載時發生錯誤:', error);
        showError('下載時發生錯誤，請重試');
    }
}

// 複製到剪貼簿
async function copyToClipboard() {
    if (!currentUrl) {
        showError('沒有可複製的 QR Code');
        return;
    }
    
    try {
        // 將 canvas 轉換為 blob
        qrcodeCanvas.toBlob(async function(blob) {
            try {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        'image/png': blob
                    })
                ]);
                showTemporaryMessage('QR Code 已複製到剪貼簿！', 'success');
            } catch (error) {
                // 如果複製圖片失敗，嘗試複製 URL
                await navigator.clipboard.writeText(currentUrl);
                showTemporaryMessage('網址已複製到剪貼簿！', 'success');
            }
        });
        
    } catch (error) {
        console.error('複製時發生錯誤:', error);
        
        // 降級方案：複製 URL
        try {
            await navigator.clipboard.writeText(currentUrl);
            showTemporaryMessage('網址已複製到剪貼簿！', 'success');
        } catch (fallbackError) {
            showError('複製功能不可用，請手動複製網址');
        }
    }
}

// 設定載入狀態
function setLoadingState(isLoading) {
    if (isLoading) {
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<span class="loading"></span> 生成中...';
        generateBtn.style.opacity = '0.7';
    } else {
        generateBtn.disabled = false;
        generateBtn.innerHTML = '生成 QR Code';
        generateBtn.style.opacity = '1';
    }
}

// 顯示錯誤訊息
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    urlInput.style.borderColor = '#e74c3c';
}

// 隱藏錯誤訊息
function hideError() {
    errorMessage.classList.remove('show');
    urlInput.style.borderColor = '#e1e5e9';
}

// 顯示臨時訊息
function showTemporaryMessage(message, type = 'info') {
    // 移除現有的臨時訊息
    const existingMessage = document.querySelector('.temporary-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // 創建新訊息
    const messageDiv = document.createElement('div');
    messageDiv.className = `temporary-message ${type}`;
    messageDiv.textContent = message;
    
    // 設定樣式
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
    `;
    
    // 設定背景顏色
    if (type === 'success') {
        messageDiv.style.background = '#28a745';
    } else if (type === 'error') {
        messageDiv.style.background = '#dc3545';
    } else {
        messageDiv.style.background = '#17a2b8';
    }
    
    // 添加到頁面
    document.body.appendChild(messageDiv);
    
    // 3秒後自動移除
    setTimeout(() => {
        messageDiv.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 300);
    }, 3000);
}

// 添加動畫 CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 工具函數：格式化 URL
function formatUrl(url) {
    // 確保 URL 有協議
    if (!url.match(/^https?:\/\//)) {
        return 'https://' + url;
    }
    return url;
}

// 工具函數：檢查是否為有效 URL
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}
