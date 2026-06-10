// Constants for coordinate mapping (on 1600x1066 scale)
const BOX_X = 560;
const BOX_Y = 280;
const BOX_WIDTH = 920;
const BOX_HEIGHT = 600;
const HIGH_RES_SCALE = 4.0; // 6400x4266 is 4x of 1600x1066

// Helper to load image as Promise
function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
  });
}

const wallContainer = document.getElementById('wishes-wall');

// Load and render wishes wall
function renderWall() {
  let wishes = [];
  try {
    wishes = JSON.parse(localStorage.getItem('tsmt_wishes')) || [];
  } catch (e) {
    wishes = [];
  }
  
  wallContainer.innerHTML = '';
  
  if (wishes.length === 0) {
    wallContainer.innerHTML = `
      <div class="empty-wall">
        <h3>Bức tường lời chúc hiện đang trống</h3>
        <p>Hãy quay trở lại trang chủ để viết lời chúc tiếp sức đầu tiên của bạn dành cho các sĩ tử.</p>
        <a href="index.html" class="btn btn-primary" style="margin-top: 1.5rem; display: inline-flex;">Tạo Lời Chúc Ngay</a>
      </div>
    `;
    return;
  }
  
  wishes.forEach(item => {
    const card = document.createElement('div');
    card.className = 'wish-card-item';
    card.id = `card-${item.id}`;
    
    // Convert newlines to breaks for preview HTML
    const formattedWish = item.wish.replace(/\n/g, '<br>');
    
    const photoHTML = item.photoBase64 
      ? `<div class="preview-photo-container"><img class="preview-photo" src="${item.photoBase64}" alt="Uploaded Photo" style="--photo-zoom: ${item.photoZoom || 1.0}; --photo-x: ${item.photoX || 0}%; --photo-y: ${item.photoY || 0}%;"></div>`
      : '';
    
    card.innerHTML = `
      <img src="template_web.webp" class="preview-bg" alt="Wish Card Background">
      
      <!-- Personal Photo Container overlay -->
      ${photoHTML}
      
      <!-- Overlay matching original layout aspect ratio -->
      <div class="preview-overlay">
        <div class="overlay-wish" style="font-size: ${item.fontSize}px; transform: translateY(${item.verticalAlign}px);">${formattedWish}</div>
        <div class="overlay-info">
          <div class="overlay-name">${item.name}</div>
          <div class="overlay-role-squad">${item.role}<br>${item.squad}</div>
        </div>
      </div>
      
      <!-- Action buttons -->
      <div class="wish-card-actions">
        <button class="action-btn download-single-btn" title="Tải ảnh chất lượng cao 6400x4266" onclick="downloadSingleCard(${item.id})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        </button>
        <button class="action-btn delete-btn" title="Xóa thẻ lời chúc" onclick="deleteCard(${item.id})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
        </button>
      </div>
    `;
    
    wallContainer.appendChild(card);
  });
}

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

// Re-generate and download high-res image for a single card
window.downloadSingleCard = async function(id) {
  let wishes = [];
  try {
    wishes = JSON.parse(localStorage.getItem('tsmt_wishes')) || [];
  } catch (e) {
    return;
  }
  
  const wishItem = wishes.find(item => item.id === id);
  if (!wishItem) return;
  
  const cardElement = document.getElementById(`card-${id}`);
  const dlButton = cardElement.querySelector('.download-single-btn');
  
  // Disable and animate button
  dlButton.disabled = true;
  dlButton.style.opacity = '0.5';
  
  try {
    // Generate high-res canvas
    const canvas = document.createElement('canvas');
    canvas.width = 6400;
    canvas.height = 4266;
    const ctx = canvas.getContext('2d');
    
    // Load high-res background
    const img = await loadImage('template_highres.webp');
    if (!img) throw new Error("Không thể tải ảnh template chất lượng cao.");
    
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    // Draw user photo if exists (clipped to circle on the left)
    if (wishItem.photoBase64) {
      const userImg = await loadImage(wishItem.photoBase64);
      if (userImg) {
        ctx.save();
        ctx.beginPath();
        // cx = 326 * 4 = 1304, cy = 550 * 4 = 2200, r = 225 * 4 = 900
        ctx.arc(1304, 2200, 900, 0, Math.PI * 2, true);
        ctx.closePath();
        ctx.clip();
        
        const imgW = userImg.width;
        const imgH = userImg.height;
        
        let drawW, drawH;
        if (imgW > imgH) {
          drawH = 1800;
          drawW = 1800 * (imgW / imgH);
        } else {
          drawW = 1800;
          drawH = 1800 * (imgH / imgW);
        }
        
        const dx = -drawW / 2;
        const dy = -drawH / 2;
        
        ctx.translate(1304, 2200);
        ctx.scale(wishItem.photoZoom || 1.0, wishItem.photoZoom || 1.0);
        
        const tx = ((wishItem.photoX || 0) / 100) * drawW;
        const ty = ((wishItem.photoY || 0) / 100) * drawH;
        ctx.translate(tx, ty);
        
        ctx.drawImage(userImg, dx, dy, drawW, drawH);
        ctx.restore();
      }
    }
    
    // Ensure font load
    await document.fonts.load("bold 1px 'UTM Avo'");
    await document.fonts.load("1px 'UTM Avo'");
    
    // Setup text configuration
    const highResFontSize = wishItem.fontSize * HIGH_RES_SCALE;
    const verticalAlignOffset = wishItem.verticalAlign * HIGH_RES_SCALE;
    
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `${highResFontSize}px 'UTM Avo'`;
    
    const boxX = BOX_X * HIGH_RES_SCALE;
    const boxY = BOX_Y * HIGH_RES_SCALE;
    const boxWidth = BOX_WIDTH * HIGH_RES_SCALE;
    const boxHeight = BOX_HEIGHT * HIGH_RES_SCALE;
    
    const leftTextX = boxX + (45 * HIGH_RES_SCALE);
    const topTextY = boxY + (45 * HIGH_RES_SCALE) + verticalAlignOffset;
    const maxTextWidth = boxWidth - (90 * HIGH_RES_SCALE);
    
    const lineHeight = highResFontSize * 1.45;
    const lines = wrapText(ctx, wishItem.wish, maxTextWidth);
    
    lines.forEach((lineObj, index) => {
      if (lineObj.isParagraphEnd || index === lines.length - 1) {
        // Last line of a paragraph stays left-aligned
        ctx.fillText(lineObj.text, leftTextX, topTextY + (index * lineHeight));
      } else {
        fillTextJustified(ctx, lineObj.text, leftTextX, topTextY + (index * lineHeight), maxTextWidth);
      }
    });
    
    // Name (bottom-right)
    const name = wishItem.name;
    const nameFontSize = (wishItem.nameSize || 20) * HIGH_RES_SCALE;
    ctx.font = `bold ${nameFontSize}px 'UTM Avo'`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    
    const rightInfoX = boxX + boxWidth - (45 * HIGH_RES_SCALE);
    const infoOffsetPx = (wishItem.infoOffset || 0) * HIGH_RES_SCALE;
    const squadY = (BOX_Y + BOX_HEIGHT - 47) * HIGH_RES_SCALE + infoOffsetPx;
    const roleY = squadY - (22 * HIGH_RES_SCALE);
    const nameY = roleY - (22 * HIGH_RES_SCALE);
    
    ctx.fillText(name, rightInfoX, nameY);
    
    // Role
    const role = wishItem.role;
    const roleFontSize = (wishItem.roleSize || 15) * HIGH_RES_SCALE;
    ctx.font = `${roleFontSize}px 'UTM Avo'`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'bottom';
    ctx.fillText(role, rightInfoX, roleY);
    
    // Squad
    const squad = wishItem.squad;
    const squadFontSize = (wishItem.roleSize || 15) * HIGH_RES_SCALE;
    ctx.font = `${squadFontSize}px 'UTM Avo'`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'bottom';
    ctx.fillText(squad, rightInfoX, squadY);
    
    // Save/Trigger download
    const cleanFilename = (str) => {
      if (!str) return "";
      return str.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9 ]/g, "").replace(/\s+/g, "_");
    };
    
    const fname = cleanFilename(wishItem.name);
    const frole = cleanFilename(wishItem.role);
    const fsquad = cleanFilename(wishItem.squad);
    const filename = `${fname}_${frole}_${fsquad}.png`;
    const link = document.createElement('a');
    
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        dlButton.disabled = false;
        dlButton.style.opacity = '1';
      }, 'image/png');
    } else {
      link.href = canvas.toDataURL('image/png');
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      dlButton.disabled = false;
      dlButton.style.opacity = '1';
    }
  } catch (e) {
    alert("Có lỗi khi tải ảnh: " + e.message);
    dlButton.disabled = false;
    dlButton.style.opacity = '1';
  };
};

// Delete card from LocalStorage
window.deleteCard = function(id) {
  if (!confirm("Bạn có chắc chắn muốn xóa thẻ lời chúc này?")) return;
  
  let wishes = [];
  try {
    wishes = JSON.parse(localStorage.getItem('tsmt_wishes')) || [];
  } catch (e) {
    wishes = [];
  }
  
  wishes = wishes.filter(item => item.id !== id);
  localStorage.setItem('tsmt_wishes', JSON.stringify(wishes));
  
  renderWall();
};

// Initialize wall rendering on load
window.addEventListener('DOMContentLoaded', () => {
  document.fonts.ready.then(() => {
    renderWall();
  });
});
