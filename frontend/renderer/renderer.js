const API_BASE = 'http://localhost:8080/api';
const CURRENT_USER_ID = 1;

let skins = [];
let selectedSkin = null;

const skinListEl = document.getElementById('skinList');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');
const loadingOverlay = document.getElementById('loadingOverlay');
const selectedSkinTitle = document.getElementById('selectedSkinTitle');
const tryOnBtn = document.getElementById('tryOnBtn');
const skinInfoEl = document.getElementById('skinInfo');
const toastEl = document.getElementById('toast');
const statusIndicator = document.getElementById('statusIndicator');
const refreshBtn = document.getElementById('refreshBtn');

function showToast(message, type = 'success') {
    toastEl.textContent = message;
    toastEl.className = `toast show ${type}`;
    setTimeout(() => {
        toastEl.className = 'toast';
    }, 3000);
}

function setLoading(show) {
    if (show) {
        loadingOverlay.classList.add('show');
    } else {
        loadingOverlay.classList.remove('show');
    }
}

function setServerStatus(online) {
    if (online) {
        statusIndicator.classList.remove('offline');
    } else {
        statusIndicator.classList.add('offline');
    }
}

async function fetchSkins() {
    try {
        const response = await fetch(`${API_BASE}/user/${CURRENT_USER_ID}/skins`);
        if (!response.ok) throw new Error('Failed to fetch skins');
        skins = await response.json();
        setServerStatus(true);
        return skins;
    } catch (error) {
        console.error('Error fetching skins:', error);
        setServerStatus(false);
        try {
            const response = await fetch(`${API_BASE}/skins`);
            if (!response.ok) throw new Error('Failed to fetch skins');
            skins = await response.json();
            skins = skins.map(s => ({ ...s, owned: false, equipped: false }));
            return skins;
        } catch (e) {
            showToast('无法连接到服务器，请确保后端服务已启动', 'error');
            return [];
        }
    }
}

function renderSkinList() {
    skinListEl.innerHTML = '';
    
    if (skins.length === 0) {
        skinListEl.innerHTML = '<div class="empty-state">暂无皮肤数据</div>';
        return;
    }
    
    skins.forEach(skin => {
        const item = document.createElement('div');
        item.className = `skin-item ${selectedSkin?.id === skin.id ? 'selected' : ''} ${skin.equipped ? 'equipped' : ''}`;
        item.innerHTML = `
            <div class="skin-thumbnail">
                <div class="placeholder">${getEmojiForSkin(skin.id)}</div>
            </div>
            <div class="skin-details">
                <div class="skin-name">${skin.name}</div>
                <div class="skin-status ${skin.owned ? 'owned' : ''}">
                    ${skin.equipped ? '已装备' : (skin.owned ? '已拥有' : '可试用')}
                </div>
            </div>
        `;
        item.addEventListener('click', () => selectSkin(skin));
        skinListEl.appendChild(item);
    });
}

function getEmojiForSkin(id) {
    const emojis = ['👤', '⚔️', '🔮', '🗡️', '👑'];
    return emojis[(id - 1) % emojis.length];
}

async function selectSkin(skin) {
    selectedSkin = skin;
    renderSkinList();
    updateSkinInfo();
    
    selectedSkinTitle.textContent = skin.name;
    tryOnBtn.disabled = false;
    tryOnBtn.textContent = skin.equipped ? '已装备' : '试穿';
    
    await drawSkinPreview(skin);
}

function updateSkinInfo() {
    if (!selectedSkin) {
        skinInfoEl.textContent = '';
        return;
    }
    
    let statusText = selectedSkin.equipped ? '✓ 当前装备中' : 
                     selectedSkin.owned ? '✓ 已拥有' : '○ 未拥有（可试用）';
    skinInfoEl.innerHTML = `
        <strong>${selectedSkin.name}</strong><br>
        <span style="color: ${selectedSkin.equipped ? '#4caf50' : 'rgba(255,255,255,0.5)'}">${statusText}</span>
    `;
}

async function drawSkinPreview(skin) {
    setLoading(true);
    
    try {
        const response = await fetch(`${API_BASE}/skin/preview/${skin.id}`);
        if (response.ok && response.headers.get('content-type').startsWith('image/')) {
            const blob = await response.blob();
            const img = new Image();
            img.onload = () => {
                drawWithImage(img, skin);
                setLoading(false);
            };
            img.onerror = () => {
                drawPlaceholder(skin);
                setLoading(false);
            };
            img.src = URL.createObjectURL(blob);
        } else {
            drawPlaceholder(skin);
            setLoading(false);
        }
    } catch (error) {
        console.error('Error loading skin image:', error);
        drawPlaceholder(skin);
        setLoading(false);
    }
}

function drawPlaceholder(skin) {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    const colors = getGradientForSkin(skin.id);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    
    drawCharacter(ctx, skin);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(getEmojiForSkin(skin.id), 0, -180);
    
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.fillText(skin.name, 0, 180);
    
    if (skin.equipped) {
        ctx.fillStyle = '#4caf50';
        ctx.font = '18px "Segoe UI", sans-serif';
        ctx.fillText('✓ 已装备', 0, 210);
    }
    
    ctx.restore();
}

function drawWithImage(img, skin) {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const bgGradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, canvas.width
    );
    const colors = getGradientForSkin(skin.id);
    bgGradient.addColorStop(0, colors[0] + '40');
    bgGradient.addColorStop(1, '#1a1a2e');
    
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const maxWidth = 280;
    const maxHeight = 380;
    let scale = Math.min(maxWidth / img.width, maxHeight / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (canvas.width - w) / 2;
    const y = (canvas.height - h) / 2 - 20;
    
    ctx.shadowColor = colors[0];
    ctx.shadowBlur = 30;
    
    ctx.drawImage(img, x, y, w, h);
    
    ctx.shadowBlur = 0;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(skin.name, canvas.width / 2, canvas.height - 50);
    
    if (skin.equipped) {
        ctx.fillStyle = '#4caf50';
        ctx.font = 'bold 16px "Segoe UI", sans-serif';
        ctx.fillText('✓ 当前装备', canvas.width / 2, canvas.height - 25);
    }
}

function getGradientForSkin(id) {
    const gradients = [
        ['#667eea', '#764ba2'],
        ['#f093fb', '#f5576c'],
        ['#4facfe', '#00f2fe'],
        ['#43e97b', '#38f9d7'],
        ['#fa709a', '#fee140']
    ];
    return gradients[(id - 1) % gradients.length];
}

function drawCharacter(ctx, skin) {
    const colors = getGradientForSkin(skin.id);
    
    ctx.fillStyle = colors[0];
    ctx.strokeStyle = colors[1];
    ctx.lineWidth = 4;
    
    ctx.beginPath();
    ctx.arc(0, -120, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.arc(-15, -125, 8, 0, Math.PI * 2);
    ctx.arc(15, -125, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.roundRect(-45, -80, 90, 120, 20);
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.roundRect(-35, -60, 70, 5, 3);
    ctx.roundRect(-35, -40, 70, 5, 3);
    ctx.fill();
    
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.roundRect(-80, -80, 30, 80, 15);
    ctx.roundRect(50, -80, 30, 80, 15);
    ctx.fill();
    ctx.stroke();
    
    ctx.beginPath();
    ctx.roundRect(-45, 35, 35, 70, 15);
    ctx.roundRect(10, 35, 35, 70, 15);
    ctx.fill();
    ctx.stroke();
}

async function equipSkin() {
    if (!selectedSkin || selectedSkin.equipped) return;
    
    tryOnBtn.disabled = true;
    tryOnBtn.textContent = '装备中...';
    
    try {
        const response = await fetch(`${API_BASE}/skin/equip`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: CURRENT_USER_ID,
                skin_id: selectedSkin.id
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`成功装备：${data.skin_name}`, 'success');
            await fetchSkins();
            selectedSkin = skins.find(s => s.id === selectedSkin.id);
            renderSkinList();
            updateSkinInfo();
            await drawSkinPreview(selectedSkin);
            tryOnBtn.textContent = '已装备';
        } else {
            throw new Error(data.error || '装备失败');
        }
    } catch (error) {
        console.error('Equip error:', error);
        showToast(error.message || '装备失败，请稍后重试', 'error');
        tryOnBtn.disabled = false;
        tryOnBtn.textContent = '试穿';
    }
}

function initCanvas() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👆 从左侧选择一个皮肤', canvas.width / 2, canvas.height / 2);
}

async function init() {
    initCanvas();
    tryOnBtn.addEventListener('click', equipSkin);
    refreshBtn.addEventListener('click', async () => {
        await fetchSkins();
        renderSkinList();
        showToast('皮肤列表已刷新', 'success');
    });
    
    await fetchSkins();
    renderSkinList();
    
    if (skins.length > 0) {
        const equipped = skins.find(s => s.equipped) || skins[0];
        if (equipped) {
            await selectSkin(equipped);
        }
    }
}

init();
