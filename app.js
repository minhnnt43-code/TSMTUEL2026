// Elements
const nameInput = document.getElementById('name-input');
const roleInput = document.getElementById('role-input');
const squadInput = document.getElementById('squad-input');
const wishInput = document.getElementById('wish-input');
const fontSizeSlider = document.getElementById('font-size-slider');
const fontSizeVal = document.getElementById('font-size-val');
const verticalAlignSlider = document.getElementById('vertical-align-slider');
const verticalAlignVal = document.getElementById('vertical-align-val');
const nameSizeSlider = document.getElementById('name-size-slider');
const nameSizeVal = document.getElementById('name-size-val');
const roleSizeSlider = document.getElementById('role-size-slider');
const roleSizeVal = document.getElementById('role-size-val');
const infoOffsetSlider = document.getElementById('info-offset-slider');
const infoOffsetVal = document.getElementById('info-offset-val');
const infoXOffsetSlider = document.getElementById('info-x-offset-slider');
const infoXOffsetVal = document.getElementById('info-x-offset-val');

// Overlay elements for live preview
const overlayWish = document.getElementById('overlay-wish-text');
const overlayName = document.getElementById('overlay-name-text');
const overlayRoleSquad = document.getElementById('overlay-role-squad-text');
const wishForm = document.getElementById('wish-form');

// Buttons
const downloadBtn = document.getElementById('download-btn');
const submitBtn = document.getElementById('submit-btn');

// Constants for coordinate mapping (on 2048x1365 scale)
const BOX_X = 670;
const BOX_Y = 380;
const BOX_WIDTH = 1240;
const BOX_HEIGHT = 750;
const HIGH_RES_SCALE = 1.28; // 2048 is 1.28x of 1600 (slider baseline)

// Submit link configuration
const SUBMIT_URL = "https://drive.google.com/drive/folders/1m07iMXx4rIRny4_n1bm5tMaPYoRJKPeW?usp=sharing";

// Update Live Preview in HTML overlay
function updatePreview() {
  const name = nameInput.value.trim() || "Nguyễn Văn A";
  const role = roleInput.value.trim() || "Tình nguyện viên";
  const squad = squadInput.value.trim() || "Đội hình Tiếp sức mùa thi";
  const wish = wishInput.value.trim() || "Chúc các bạn thi tốt!";
  
  const fontSize = fontSizeSlider.value;
  const verticalAlign = parseInt(verticalAlignSlider.value);
  
  fontSizeVal.textContent = fontSize + 'px';
  verticalAlignVal.textContent = (verticalAlign > 0 ? '+' : '') + verticalAlign + 'px';
  
  const nameSize = parseInt(nameSizeSlider.value);
  const roleSize = parseInt(roleSizeSlider.value);
  const infoOffset = parseInt(infoOffsetSlider.value);
  const infoXOffset = parseInt(infoXOffsetSlider.value);
  nameSizeVal.textContent = nameSize + 'px';
  roleSizeVal.textContent = roleSize + 'px';
  infoOffsetVal.textContent = (infoOffset > 0 ? '+' : '') + infoOffset + 'px';
  infoXOffsetVal.textContent = (infoXOffset > 0 ? '+' : '') + infoXOffset + 'px';
  
  // Update texts in overlay
  overlayWish.innerHTML = wish.replace(/\n/g, '<br>');
  const fontSizeCqi = fontSize / 16;
  overlayWish.style.fontSize = `calc(${fontSizeCqi} * 1cqi)`;
  // Adjust vertical offset by translating the text element
  const verticalAlignCqi = verticalAlign / 16;
  overlayWish.style.transform = `translateY(calc(${verticalAlignCqi} * 1cqi))`;
  
  overlayName.textContent = name;
  overlayName.style.fontSize = `calc(${nameSize / 16} * 1cqi)`;
  overlayRoleSquad.textContent = `${role} ${squad}`;
  overlayRoleSquad.style.fontSize = `calc(${roleSize / 16} * 1cqi)`;
  
  // Apply info vertical + horizontal offset
  const infoEl = document.querySelector('.overlay-info');
  if (infoEl) {
    const infoOffsetCqi = infoOffset / 16;
    const infoXOffsetCqi = infoXOffset / 16;
    infoEl.style.transform = `translate(calc(${infoXOffsetCqi} * 1cqi), calc(${infoOffsetCqi} * 1cqi))`;
  }
}

// Attach live preview updates
[nameInput, roleInput, squadInput, wishInput, fontSizeSlider, verticalAlignSlider, nameSizeSlider, roleSizeSlider, infoOffsetSlider, infoXOffsetSlider].forEach(el => {
  el.addEventListener('input', updatePreview);
});

// Auto-capitalize each word in name input
nameInput.addEventListener('input', () => {
  const cursorPos = nameInput.selectionStart;
  nameInput.value = nameInput.value.replace(/(?:^|\s)\S/g, (match) => match.toUpperCase());
  nameInput.setSelectionRange(cursorPos, cursorPos);
});

// Run preview on load
window.addEventListener('DOMContentLoaded', () => {
  // Check and wait for fonts to load for preview
  document.fonts.ready.then(() => {
    updatePreview();
  });
});

// Auto wrap text helper for Canvas
function wrapText(context, text, maxWidth) {
  // Support manual line breaks by splitting by newline first
  const paragraphs = text.split('\n');
  let lines = [];
  
  paragraphs.forEach(paragraph => {
    const words = paragraph.split(' ');
    let line = '';
    
    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + ' ';
      let metrics = context.measureText(testLine);
      let testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        lines.push({ text: line.trim(), isParagraphEnd: false });
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push({ text: line.trim(), isParagraphEnd: true });
  });
  
  return lines;
}

// Generate image using canvas in full resolution (6400x4266 px)
function generateCanvasCard() {
  return new Promise((resolve, reject) => {
    // Create offscreen canvas at high resolution
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1365;
    const ctx = canvas.getContext('2d');
    
    // Draw loading overlay or set status
    downloadBtn.disabled = true;
    downloadBtn.textContent = "Đang xử lý...";
    
    // Load high-res template image
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = 'template.png';
    
    img.onload = async () => {
      try {
        // Fill background white first
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 0. Draw user uploaded photo BEHIND the template
        if (userUploadedImage) {
          const photoZoomVal = parseFloat(document.getElementById('photo-zoom').value) || 1.0;
          const photoXVal = parseInt(document.getElementById('photo-x').value) || 0;
          const photoYVal = parseInt(document.getElementById('photo-y').value) || 0;
          
          ctx.save();
          
          const imgW = userUploadedImage.width;
          const imgH = userUploadedImage.height;
          
          let drawW, drawH;
          if (imgW > imgH) {
            drawH = 600;
            drawW = 600 * (imgW / imgH);
          } else {
            drawW = 600;
            drawH = 600 * (imgH / imgW);
          }
          
          const dx = -drawW / 2;
          const dy = -drawH / 2;
          
          ctx.translate(405, 670);
          ctx.scale(photoZoomVal, photoZoomVal);
          
          const tx = (photoXVal / 100) * drawW;
          const ty = (photoYVal / 100) * drawH;
          ctx.translate(tx, ty);
          
          ctx.drawImage(userUploadedImage, dx, dy, drawW, drawH);
          ctx.restore();
        }

        // Draw the template overlay (transparent hole will reveal photo)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Ensure font is loaded before rendering
        await document.fonts.load("bold 1px 'UTM Avo'");
        await document.fonts.load("normal 1px 'UTM Avo'");
        
        // 1. Render Wish Content
        const rawWish = wishInput.value.trim() || "Chúc các bạn thi tốt!";
        const baseFontSize = parseInt(fontSizeSlider.value);
        const highResFontSize = baseFontSize * HIGH_RES_SCALE;
        const verticalAlignOffset = parseInt(verticalAlignSlider.value) * HIGH_RES_SCALE;
        
        // Setup font properties
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `${highResFontSize}px 'UTM Avo'`;
        
        // Calculate dimensions on high-res
        const boxX = BOX_X;
        const boxY = BOX_Y;
        const boxWidth = BOX_WIDTH;
        const boxHeight = BOX_HEIGHT;
        
        // Draw justified text on canvas
function fillTextJustified(ctx, text, x, y, maxWidth) {
  const words = text.split(' ');
  if (words.length <= 1) {
    ctx.fillText(text, x, y);
    return;
  }
  const totalWordsWidth = words.reduce((sum, word) => sum + ctx.measureText(word).width, 0);
  const totalSpaceWidth = maxWidth - totalWordsWidth;
  const spaceWidth = totalSpaceWidth / (words.length - 1);
  
  let currentX = x;
  words.forEach((word, i) => {
    ctx.fillText(word, currentX, y);
    currentX += ctx.measureText(word).width + spaceWidth;
  });
}

        const leftTextX = boxX + (45 * HIGH_RES_SCALE);
        const topTextY = boxY + (45 * HIGH_RES_SCALE) + verticalAlignOffset;
        const maxTextWidth = boxWidth - (90 * HIGH_RES_SCALE);
        
        const lineHeight = highResFontSize * 1.45;
        const lines = wrapText(ctx, rawWish, maxTextWidth);
        
        lines.forEach((lineObj, index) => {
          if (lineObj.isParagraphEnd || index === lines.length - 1) {
            // Last line of a paragraph stays left-aligned
            ctx.fillText(lineObj.text, leftTextX, topTextY + (index * lineHeight));
          } else {
            fillTextJustified(ctx, lineObj.text, leftTextX, topTextY + (index * lineHeight), maxTextWidth);
          }
        });
        
        // 2. Render Author Name (bottom-right)
        const name = nameInput.value.trim() || "Nguyễn Văn A";
        const nameFontSize = parseInt(nameSizeSlider.value) * HIGH_RES_SCALE;
        ctx.font = `bold ${nameFontSize}px 'UTM Avo'`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        
        const rightInfoX = boxX + boxWidth - (45 * HIGH_RES_SCALE) + (parseInt(infoXOffsetSlider.value) * HIGH_RES_SCALE);
        const infoOffsetPx = parseInt(infoOffsetSlider.value) * HIGH_RES_SCALE;
        const roleSquadY = boxY + boxHeight - (47 * HIGH_RES_SCALE) + infoOffsetPx;
        const nameY = roleSquadY - (35 * HIGH_RES_SCALE);
        
        ctx.fillText(name, rightInfoX, nameY);
        
        // 3. Render Role + Squad (combined single line)
        const role = roleInput.value.trim() || "Tình nguyện viên";
        const squad = squadInput.value.trim() || "Chương trình Tiếp sức mùa thi UEL 2026";
        const roleSquadText = `${role} ${squad}`;
        const roleFontSize = parseInt(roleSizeSlider.value) * HIGH_RES_SCALE;
        ctx.font = `${roleFontSize}px 'UTM Avo'`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'bottom';
        ctx.fillText(roleSquadText, rightInfoX, roleSquadY);
        
        // 5. Save to LocalStorage
        let userPhotoBase64 = null;
        if (userUploadedImage) {
          try {
            const thumbCanvas = document.createElement('canvas');
            thumbCanvas.width = 120;
            thumbCanvas.height = 120;
            const tCtx = thumbCanvas.getContext('2d');
            tCtx.beginPath();
            tCtx.arc(60, 60, 60, 0, Math.PI * 2, true);
            tCtx.closePath();
            tCtx.clip();
            
            // Draw thumbnail applying user offsets and scale
            const photoZoomVal = parseFloat(document.getElementById('photo-zoom').value) || 1.0;
            const photoXVal = parseInt(document.getElementById('photo-x').value) || 0;
            const photoYVal = parseInt(document.getElementById('photo-y').value) || 0;
            
            const imgW = userUploadedImage.width;
            const imgH = userUploadedImage.height;
            
            let drawW, drawH;
            if (imgW > imgH) {
              drawH = 120;
              drawW = 120 * (imgW / imgH);
            } else {
              drawW = 120;
              drawH = 120 * (imgH / imgW);
            }
            
            tCtx.translate(60, 60);
            tCtx.scale(photoZoomVal, photoZoomVal);
            
            const tx = (photoXVal / 100) * drawW;
            const ty = (photoYVal / 100) * drawH;
            tCtx.translate(tx, ty);
            
            tCtx.drawImage(userUploadedImage, -drawW / 2, -drawH / 2, drawW, drawH);
            userPhotoBase64 = thumbCanvas.toDataURL('image/jpeg', 0.6);
          } catch (e) {
            console.error("Failed to generate photo thumbnail", e);
          }
        }
        const photoZoomVal = parseFloat(document.getElementById('photo-zoom').value) || 1.0;
        const photoXVal = parseInt(document.getElementById('photo-x').value) || 0;
        const photoYVal = parseInt(document.getElementById('photo-y').value) || 0;
        saveWishToLocalStorage(name, role, squad, rawWish, baseFontSize, verticalAlignOffset / HIGH_RES_SCALE, userPhotoBase64, photoZoomVal, photoXVal, photoYVal, parseInt(nameSizeSlider.value), parseInt(roleSizeSlider.value), parseInt(infoOffsetSlider.value), parseInt(infoXOffsetSlider.value));
        
        resolve(canvas);
      } catch (err) {
        reject(err);
      } finally {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Tải Ảnh Thẻ
        `;
      }
    };
    
    img.onerror = (err) => {
      downloadBtn.disabled = false;
      downloadBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        Tải Ảnh Thẻ
      `;
      reject(new Error("Không thể tải ảnh template chất lượng cao."));
    };
  });
}

// Save to LocalStorage Helper
function saveWishToLocalStorage(name, role, squad, wish, fontSize, verticalAlign, photoBase64, photoZoom, photoX, photoY, nameSize, roleSize, infoOffset, infoXOffset) {
  const wishItem = {
    id: Date.now(),
    name: name,
    role: role,
    squad: squad,
    wish: wish,
    fontSize: fontSize || 18,
    verticalAlign: verticalAlign || 0,
    photoBase64: photoBase64 || null,
    photoZoom: photoZoom || 1.0,
    photoX: photoX || 0,
    photoY: photoY || 0,
    nameSize: nameSize || 20,
    roleSize: roleSize || 15,
    infoOffset: infoOffset || 0,
    infoXOffset: infoXOffset || 0,
    timestamp: new Date().toLocaleString('vi-VN')
  };
  
  let wishes = [];
  try {
    wishes = JSON.parse(localStorage.getItem('tsmt_wishes')) || [];
  } catch (e) {
    wishes = [];
  }
  
  wishes.unshift(wishItem);
  localStorage.setItem('tsmt_wishes', JSON.stringify(wishes));
}

// Download Button Click Handler
downloadBtn.addEventListener('click', async () => {
  if (!wishForm.checkValidity()) {
    wishForm.reportValidity();
    return;
  }
  
  try {
    const canvas = await generateCanvasCard();
    
    // Create direct download download
    const link = document.createElement('a');
    
    // Format filename as LamQuocMinh_Doitruong_DoihinhDiemthi8
    const removeDiacritics = (str) => {
      if (!str) return "";
      return str.trim()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "D");
    };
    
    const fname = removeDiacritics(nameInput.value || "Nguyen Van A").replace(/\s+/g, "");
    const frole = removeDiacritics(roleInput.value || "Tinh nguyen vien").replace(/\s+/g, "");
    const fsquad = removeDiacritics(squadInput.value || "Doi hinh")
      .replace(/ho tro /gi, "")
      .replace(/Chuong trinh /gi, "")
      .replace(/\s+/g, "")
      .replace(/0+(\d)/g, "$1");
    const filename = `${fname}_${frole}_${fsquad}.png`;
    
    // Check if browser supports canvas.toBlob (recommended for large images)
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 'image/png');
    } else {
      // Fallback to dataURL
      link.href = canvas.toDataURL('image/png');
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  } catch (err) {
    alert("Có lỗi xảy ra: " + err.message);
  }
});

// Submit Button Click Handler
submitBtn.addEventListener('click', async () => {
  if (!wishForm.checkValidity()) {
    wishForm.reportValidity();
    return;
  }
  
  // Submit action will first prompt to download or save, then open URL
  try {
    // Generate and save to local storage
    const canvas = await generateCanvasCard();
    
    // Advise the user and redirect to form submission
    alert("Thẻ lời chúc của bạn đã được lưu thành công vào 'Bức tường lời chúc' trên trình duyệt!\nHệ thống sẽ chuyển hướng bạn đến biểu mẫu nộp ảnh thẻ của ban tổ chức. Hãy tải ảnh thẻ lên biểu mẫu nhé.");
    
    // Open the submission URL in a new tab
    window.open(SUBMIT_URL, '_blank');
  } catch (err) {
    alert("Có lỗi xảy ra: " + err.message);
  }
});

// Image Upload logic for Live Preview
const imageInput = document.getElementById('image-input');
const previewPhoto = document.getElementById('preview-photo');
const fileNameDisplay = document.getElementById('file-name');
const photoAdjustments = document.getElementById('photo-adjustments');

const photoZoomSlider = document.getElementById('photo-zoom');
const photoZoomVal = document.getElementById('photo-zoom-val');
const photoXSlider = document.getElementById('photo-x');
const photoXVal = document.getElementById('photo-x-val');
const photoYSlider = document.getElementById('photo-y');
const photoYVal = document.getElementById('photo-y-val');

let userUploadedImage = null;

// Update Photo Preview transform
function updatePhotoTransform() {
  const zoom = photoZoomSlider.value;
  const x = photoXSlider.value;
  const y = photoYSlider.value;
  
  photoZoomVal.textContent = zoom + 'x';
  photoXVal.textContent = (x > 0 ? '+' : '') + x + '%';
  photoYVal.textContent = (y > 0 ? '+' : '') + y + '%';
  
  // Update CSS variables
  previewPhoto.style.setProperty('--photo-zoom', zoom);
  previewPhoto.style.setProperty('--photo-x', x + '%');
  previewPhoto.style.setProperty('--photo-y', y + '%');
}

// Bind photo adjustment sliders
[photoZoomSlider, photoXSlider, photoYSlider].forEach(slider => {
  slider.addEventListener('input', updatePhotoTransform);
});

imageInput.addEventListener('change', (e) => {
  const file = e.target.value ? e.target.files[0] : null;
  if (file) {
    fileNameDisplay.textContent = file.name;
    fileNameDisplay.style.color = '#0a58ca';
    fileNameDisplay.style.fontWeight = 'bold';
    photoAdjustments.style.display = 'block'; // Show adjustment sliders
    
    const reader = new FileReader();
    reader.onload = (event) => {
      previewPhoto.src = event.target.result;
      previewPhoto.style.display = 'block';
      
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        userUploadedImage = img;
        // Reset sliders
        photoZoomSlider.value = 1.0;
        photoXSlider.value = 0;
        photoYSlider.value = 0;
        updatePhotoTransform();
      };
    };
    reader.readAsDataURL(file);
  } else {
    fileNameDisplay.textContent = 'Chưa chọn ảnh nào';
    fileNameDisplay.style.color = '';
    fileNameDisplay.style.fontWeight = '';
    photoAdjustments.style.display = 'none'; // Hide adjustment sliders
    previewPhoto.src = '';
    previewPhoto.style.display = 'none';
    userUploadedImage = null;
  }
});
