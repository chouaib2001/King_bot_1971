// ملف التحليل المتطور للشارتات (نسخة المتداول المحترف) - الإصدار 5.3 (Final Fix)
'use strict';

// =================================================================================
// CONFIGURATION OBJECT
// =================================================================================
const config = {
    debug: false, // Set to false for production
    // Candle Analysis Settings
    candles: {
        scanCount: 50,
        minWidth: 4,
        chartAreaRatio: 0.9,
        // Stricter color definitions to correctly separate candles
        greenCandle: (r, g, b) => g > r * 1.15 && g > b * 1.15 && g > 90 && r < 150 && b < 150,
        redCandle: (r, g, b) => r > g * 1.15 && r > b * 1.15 && r > 90 && g < 150 && b < 150,
    },
    // Support & Resistance Analysis Settings
    supportResistance: {
        zoneProximity: 0.03, // 3% of image height
        minTouches: 2,
        clusterTolerance: 0.03, // 3% tolerance for clustering S/R levels
    },
    // Scoring Settings
    scores: {
        pattern: 2.0,
        engulfing: 3.0,
        morningStar: 4.0,
        eveningStar: 4.0,
        hammer: 2.5,
        shootingStar: 2.5,
        support: 4.0,
        resistance: 4.0,
    },
    // Recommendation Settings
    confidence: {
        base: 50,
        multiplier: 5,
        holdBase: 40,
        holdMultiplier: 10,
    },
    holdThreshold: 0.5, // Low threshold to force a decision
};

// =================================================================================
// MAIN ANALYSIS FUNCTION
// =================================================================================
async function performAdvancedAnalysis(file) {
    if (config.debug) console.clear();
    if (config.debug) console.log('Starting analysis with config:', config);

    const startTime = Date.now();
    const progressFill = document.getElementById('progressFill');
    const steps = {
        step1: document.getElementById('step1'),
        step2: document.getElementById('step2'),
        step3: document.getElementById('step3'),
        step4: document.getElementById('step4'),
    };

    try {
        document.getElementById('analysisArea').style.display = 'block';
        document.getElementById('resultsArea').style.display = 'none';
        
        Object.values(steps).forEach(step => step?.classList.remove('active'));
        
        if (progressFill) progressFill.style.width = '10%';
        steps.step1?.classList.add('active');

        const [imageData, img] = await loadImageData(file);
        if (progressFill) progressFill.style.width = '25%';
        
        const candleAnalysis = await analyzeCandlesticks(imageData);
        if (progressFill) progressFill.style.width = '50%';
        steps.step2?.classList.add('active');

        const supportResistanceAnalysis = await analyzeSupportResistance(candleAnalysis.candles, imageData.height);
        if (progressFill) progressFill.style.width = '75%';
        steps.step3?.classList.add('active');

        const recommendation = generateProfessionalRecommendation(candleAnalysis, supportResistanceAnalysis);
        if (progressFill) progressFill.style.width = '100%';
        steps.step4?.classList.add('active');

        const analysisTime = ((Date.now() - startTime) / 1000).toFixed(2);

        setTimeout(() => {
            displayAdvancedResults(recommendation, candleAnalysis, supportResistanceAnalysis, analysisTime, img);
        }, 500);

    } catch (error) {
        console.error('ANALYSIS FAILED:', error);
        showError(`حدث خطأ أثناء التحليل: ${error.message}`)
        resetAnalyzer();
    } finally {
        analysisInProgress = false;
    }
}

// =================================================================================
// HELPER FUNCTIONS
// =================================================================================

function loadImageData(file) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const img = new Image();
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                if (config.debug) console.log('Image loaded successfully:', { width: img.width, height: img.height });
                resolve([imageData, img]);
            } catch (e) {
                reject(new Error('فشل في قراءة بيانات الصورة. قد تكون الصورة من مصدر غير موثوق.'));
            }
        };
        img.onerror = () => reject(new Error('فشل في تحميل الصورة'));
        img.src = URL.createObjectURL(file);
    });
}

// =================================================================================
// CORE ANALYSIS MODULES
// =================================================================================

async function analyzeCandlesticks(imageData) {
    const { data: pixels, width, height } = imageData;
    const cfg = config.candles;
    const chartAreaHeight = height * cfg.chartAreaRatio;

    let candles = [];
    let currentCandle = null;
    for (let x = width - 1; x > 0; x--) {
        let isCandleColumn = false;
        for (let y = 0; y < chartAreaHeight; y++) {
            const i = (y * width + x) * 4;
            if (cfg.greenCandle(pixels[i], pixels[i + 1], pixels[i + 2]) || cfg.redCandle(pixels[i], pixels[i + 1], pixels[i + 2])) {
                isCandleColumn = true;
                break;
            }
        }

        if (isCandleColumn) {
            if (!currentCandle) currentCandle = { x_end: x, x_start: x };
            currentCandle.x_start = x;
        } else {
            if (currentCandle && (currentCandle.x_end - currentCandle.x_start) >= cfg.minWidth) {
                candles.push(currentCandle);
                if (candles.length >= cfg.scanCount) break;
            }
            currentCandle = null;
        }
    }
    if (currentCandle && (currentCandle.x_end - currentCandle.x_start) >= cfg.minWidth && candles.length < cfg.scanCount) {
        candles.push(currentCandle);
    }

    if (candles.length === 0) {
        if (config.debug) console.error('No candles found!');
        throw new Error("لم يتم العثور على أي شموع في الصورة. تأكد من أن ألوان الشموع واضحة ومختلفة عن الخلفية.");
    }

    for (const candle of candles) {
        const midX = Math.round((candle.x_start + candle.x_end) / 2);
        let high = height, low = 0, bodyHigh = height, bodyLow = 0, greenPixels = 0, redPixels = 0;

        for (let y = 0; y < chartAreaHeight; y++) {
            const i = (y * width + midX) * 4;
            if (cfg.greenCandle(pixels[i], pixels[i + 1], pixels[i + 2]) || cfg.redCandle(pixels[i], pixels[i + 1], pixels[i + 2])) {
                if (high === height) high = y;
                low = y;
            }
        }

        for (let y = high; y <= low; y++) {
            const i = (y * width + midX) * 4;
            if (cfg.greenCandle(pixels[i], pixels[i + 1], pixels[i + 2])) greenPixels++;
            if (cfg.redCandle(pixels[i], pixels[i + 1], pixels[i + 2])) redPixels++;
        }

        candle.isGreen = greenPixels > redPixels;
        candle.isRed = redPixels > greenPixels;

        let inBody = false;
        for (let y = high; y <= low; y++) {
            const i = (y * width + midX) * 4;
            const isColorMatch = (candle.isGreen && cfg.greenCandle(pixels[i], pixels[i+1], pixels[i+2])) || (candle.isRed && cfg.redCandle(pixels[i], pixels[i+1], pixels[i+2]));
            if (isColorMatch) {
                if (!inBody) bodyHigh = y;
                bodyLow = y;
                inBody = true;
            }
        }
        candle.high = high;
        candle.low = low;
        candle.height = low - high;
        if (candle.height <= 0) continue; // Skip invalid candles

        candle.bodyTop = bodyHigh;
        candle.bodyBottom = bodyLow;
        candle.open = candle.isGreen ? bodyLow : bodyHigh;
        candle.close = candle.isGreen ? bodyHigh : bodyLow;
        candle.body = Math.abs(candle.open - candle.close);
        candle.upperWick = (candle.isGreen ? candle.close : candle.open) - candle.high;
        candle.lowerWick = candle.low - (candle.isGreen ? candle.open : candle.close);
    }
    
    candles.reverse();
    const validCandles = candles.filter(c => c.height > 0);
    if (config.debug) console.log(`Found ${validCandles.length} valid candles.`);

    let detectedPatterns = [];
    if (validCandles.length > 2) {
        const c2 = validCandles[validCandles.length - 3];
        const c1 = validCandles[validCandles.length - 2];
        const c0 = validCandles[validCandles.length - 1];

        // --- Single Candle Patterns (c0) ---
        if (c0.body < c0.height * 0.1) detectedPatterns.push({ name: "Doji", text: "شمعة دوجي (Doji)", signal: "HOLD" });
        if (c0.lowerWick > c0.body * 2 && c0.upperWick < c0.body * 0.5) detectedPatterns.push({ name: "Hammer", text: "شمعة المطرقة (Hammer)", signal: "CALL" });
        if (c0.upperWick > c0.body * 2 && c0.lowerWick < c0.body * 0.5) detectedPatterns.push({ name: "Shooting Star", text: "شمعة الشهاب (Shooting Star)", signal: "PUT" });

        // --- Two Candle Patterns (c1, c0) ---
        if (c0.isGreen && c1.isRed && c0.close > c1.open && c0.open < c1.close) detectedPatterns.push({ name: "Bullish Engulfing", text: "نمط ابتلاع شرائي (Engulfing)", signal: "CALL" });
        if (c0.isRed && c1.isGreen && c0.close < c1.open && c0.open > c1.close) detectedPatterns.push({ name: "Bearish Engulfing", text: "نمط ابتلاع بيعي (Engulfing)", signal: "PUT" });
        
        // --- Three Candle Patterns (c2, c1, c0) ---
        if (c2.isRed && c1.body < c1.height * 0.2 && c1.open > c2.close && c0.isGreen && c0.close > c2.open) detectedPatterns.push({ name: "Morning Star", text: "نمط نجمة الصباح (Morning Star)", signal: "CALL" });
        if (c2.isGreen && c1.body < c1.height * 0.2 && c1.open < c2.close && c0.isRed && c0.close < c2.open) detectedPatterns.push({ name: "Evening Star", text: "نمط نجمة المساء (Evening Star)", signal: "PUT" });
    }

    if (config.debug) console.log('Detected patterns:', detectedPatterns);
    const mainPattern = detectedPatterns.length > 0 ? detectedPatterns[detectedPatterns.length - 1] : { text: "لم يتم تحديد نمط", signal: "HOLD" };
    return { pattern: mainPattern.text, signal: mainPattern.signal, patterns: detectedPatterns, candles: validCandles };
}


async function analyzeSupportResistance(candles, imageHeight) {
    if (candles.length < 5) return { supports: [], resistances: [], signal: 'HOLD', level: 'لا توجد بيانات كافية' };

    const cfg = config.supportResistance;
    const points = [];
    candles.forEach(c => {
        points.push({ y: c.high, type: 'high' });
        points.push({ y: c.low, type: 'low' });
    });

    points.sort((a, b) => a.y - b.y);

    if (points.length === 0) return { supports: [], resistances: [], signal: 'HOLD', level: 'لا توجد بيانات كافية' };

    const levels = [];
    let currentLevel = { sum: points[0].y, touches: 1, values: [points[0].y] };

    for (let i = 1; i < points.length; i++) {
        if ((points[i].y - currentLevel.values[currentLevel.values.length - 1]) < imageHeight * cfg.clusterTolerance) {
            currentLevel.sum += points[i].y;
            currentLevel.touches++;
            currentLevel.values.push(points[i].y);
        } else {
            if (currentLevel.touches >= cfg.minTouches) {
                levels.push({ level: Math.round(currentLevel.sum / currentLevel.touches), touches: currentLevel.touches });
            }
            currentLevel = { sum: points[i].y, touches: 1, values: [points[i].y] };
        }
    }
    if (currentLevel.touches >= cfg.minTouches) {
        levels.push({ level: Math.round(currentLevel.sum / currentLevel.touches), touches: currentLevel.touches });
    }
    if (config.debug) console.log(`Found ${levels.length} potential S/R levels.`);

    const lastCandle = candles[candles.length - 1];
    const lastClose = lastCandle.close;

    const supports = levels.filter(l => l.level > lastClose).sort((a, b) => a.level - b.level);
    const resistances = levels.filter(l => l.level < lastClose).sort((a, b) => b.level - a.level);
    if (config.debug) console.log(`Found ${supports.length} supports and ${resistances.length} resistances.`);

    let signal = 'HOLD';
    let level = 'السعر بين الدعم والمقاومة';

    const nearestResistance = resistances.length > 0 ? resistances[0] : null;
    const nearestSupport = supports.length > 0 ? supports[0] : null;

    if (nearestResistance && (Math.abs(lastClose - nearestResistance.level) < imageHeight * cfg.zoneProximity)) {
        signal = 'PUT';
        level = `يقترب من مقاومة (${nearestResistance.touches} لمسات)`;
    } else if (nearestSupport && (Math.abs(lastClose - nearestSupport.level) < imageHeight * cfg.zoneProximity)) {
        signal = 'CALL';
        level = `يقترب من دعم (${nearestSupport.touches} لمسات)`;
    }
    
    if (config.debug) console.log(`S/R analysis result: signal=${signal}, level=${level}`);
    return { supports, resistances, signal, level, levels };
}


// =================================================================================
// RECOMMENDATION ENGINE
// =================================================================================

function generateProfessionalRecommendation(candle, sr) {
    let buyScore = 0, sellScore = 0, summary = [];
    const sc = config.scores;

    // Score based on all detected patterns
    if (candle.patterns.length > 0) {
        candle.patterns.forEach(p => {
            if (p.signal === 'CALL') {
                const score = sc[p.name.replace(/\s/g, '')] || sc.pattern;
                buyScore += score;
                summary.push({ icon: '🕯️', text: `نمط إيجابي: **${p.text}** (+${score})`, type: 'buy' });
            } else if (p.signal === 'PUT') {
                const score = sc[p.name.replace(/\s/g, '')] || sc.pattern;
                sellScore += score;
                summary.push({ icon: '🕯️', text: `نمط سلبي: **${p.text}** (+${score})`, type: 'sell' });
            }
        });
    }

    // Score based on S/R
    if (sr.signal === 'CALL') {
        buyScore += sc.support;
        summary.push({ icon: '📈', text: `السعر يرتد من **مستوى دعم** مهم. (+${sc.support})`, type: 'buy' });
    } else if (sr.signal === 'PUT') {
        sellScore += sc.resistance;
        summary.push({ icon: '📉', text: `السعر يواجه **مستوى مقاومة** قوي. (+${sc.resistance})`, type: 'sell' });
    }

    if (config.debug) console.log(`Scores: Buy=${buyScore}, Sell=${sellScore}`);

    let recommendation, confidence, strength, color;
    const scoreDifference = Math.abs(buyScore - sellScore);
    const conf = config.confidence;

    if (buyScore === sellScore || scoreDifference < config.holdThreshold) {
        recommendation = "⏸️ HOLD";
        strength = "إشارة غير واضحة، يفضل الانتظار";
        color = "var(--text-muted)";
        confidence = conf.holdBase + scoreDifference * conf.holdMultiplier;
    } else if (buyScore > sellScore) {
        recommendation = "🔵 CALL";
        strength = "إشارة صعود محتملة";
        color = "var(--success-green)";
        confidence = Math.min(98, conf.base + scoreDifference * conf.multiplier);
    } else {
        recommendation = "🔴 PUT";
        strength = "إشارة هبوط محتملة";
        color = "var(--danger-red)";
        confidence = Math.min(98, conf.base + scoreDifference * conf.multiplier);
    }
    
    if (config.debug) console.log('Final Recommendation:', { recommendation, confidence, strength });
    return { recommendation, confidence: Math.round(confidence), strength, color, summary };
}

// =================================================================================
// DISPLAY & UTILITIES
// =================================================================================

function displayAdvancedResults(recommendation, candle, sr, analysisTime, img) {
    document.getElementById('analysisArea').style.display = 'none';
    document.getElementById('resultsArea').style.display = 'block';
    const el = (id) => document.getElementById(id);

    const canvas = el('visualAnalysisCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    
    // Draw S/R lines
    ctx.lineWidth = 2;
    ctx.font = "14px Cairo";
    ctx.textBaseline = 'bottom';

    if (config.debug) console.log('Drawing S/R lines. Supports:', sr.supports, 'Resistances:', sr.resistances);

    if(sr.resistances && sr.resistances.length > 0) {
        const resLevel = sr.resistances[0];
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; // danger-red
        ctx.fillStyle = 'rgba(239, 68, 68, 1)';
        ctx.textAlign = "left";
        ctx.beginPath();
        ctx.moveTo(0, resLevel.level);
        ctx.lineTo(canvas.width, resLevel.level);
        ctx.stroke();
        ctx.fillText(`مقاومة (${resLevel.touches} لمسات)`, 5, resLevel.level - 5);
    }
    if(sr.supports && sr.supports.length > 0) {
        const supLevel = sr.supports[0];
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.7)'; // success-green
        ctx.fillStyle = 'rgba(34, 197, 94, 1)';
        ctx.textAlign = "left";
        ctx.beginPath();
        ctx.moveTo(0, supLevel.level);
        ctx.lineTo(canvas.width, supLevel.level);
        ctx.stroke();
        ctx.fillText(`دعم (${supLevel.touches} لمسات)`, 5, supLevel.level - 5);
    }


    el('recommendation').textContent = recommendation.recommendation;
    el('recommendation').style.color = recommendation.color;
    el('confidence').textContent = `نسبة الثقة: ${recommendation.confidence}%`;
    el('strength').textContent = recommendation.strength;
    el('candlePattern').textContent = candle.pattern;
    el('srValue').textContent = sr.level;
    

    const summaryList = el('analysisSummary');
    summaryList.innerHTML = '';
    if (recommendation.summary.length > 0) {
        recommendation.summary.forEach(item => {
            const li = document.createElement('li');
            li.className = item.type;
            li.innerHTML = `<span class="summary-icon">${item.icon}</span> ${item.text}`;
            summaryList.appendChild(li);
        });
    } else {
        const li = document.createElement('li');
        li.className = 'neutral';
        li.innerHTML = `<span class="summary-icon">🤔</span> لا توجد إشارات قوية حالياً، يفضل الحياد.`;
        summaryList.appendChild(li);
    }


    if (config.debug) console.log('Final displayed data:', { recommendation, candle, sr, analysisTime });
    startResultsCountdown();
}

function startResultsCountdown() {
    let countdown = 5; // Countdown set to 5 seconds as requested
    const resultsArea = document.getElementById('resultsArea');
    if (!resultsArea) return;

    const oldCountdown = document.querySelector('.countdown-overlay');
    if(oldCountdown) oldCountdown.remove();

    const countdownOverlay = document.createElement('div');
    countdownOverlay.className = 'countdown-overlay';
    countdownOverlay.innerHTML = `
        <div class="countdown-text">
            <div>ستختفي التوصية خلال</div>
            <div class="countdown-number" id="countdownNumber">${countdown}</div>
            <div>ثوانٍ</div>
        </div>
    `;
    setTimeout(() => {
        resultsArea.style.position = 'relative';
        resultsArea.appendChild(countdownOverlay);
        const countdownInterval = setInterval(() => {
            countdown--;
            const countdownNumberEl = document.getElementById('countdownNumber');
            if (countdownNumberEl) countdownNumberEl.textContent = countdown;
            if (countdown <= 0) {
                clearInterval(countdownInterval);
                resultsArea.classList.add('fade-out');
                setTimeout(() => {
                    resetAnalyzer();
                    clearImageData();
                }, 1000);
            }
        }, 1000);
    }, 1000);
}

if (typeof window !== 'undefined') {
    window.performAdvancedAnalysis = performAdvancedAnalysis;
}