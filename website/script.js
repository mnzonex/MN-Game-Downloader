/**
 * MN Game Downloader - Website JavaScript
 * ========================================
 * Handles: Mobile navbar, Download modal, Scroll animations, Smooth scroll
 * Author: H M MADHUSHA NIMSARA
 */

/* ============================================
   1. MOBILE NAVIGATION TOGGLE
   ============================================ */

const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('active');
    });

    // Close menu when a link is clicked
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
        });
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
        }
    });
}


/* ============================================
   2. NAVBAR SCROLL EFFECT
   ============================================ */

const navbar = document.querySelector('.navbar');

if (navbar) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}


/* ============================================
   3. DOWNLOAD MODAL POPUP & AUTO DOWNLOAD
   ============================================ */

const downloadModal = document.getElementById('downloadModal');

/**
 * Shows the download success modal AND triggers direct .exe download
 */
function showDownloadModal() {
    if (typeof window.mnGameDownloaderDetectBlocker === 'function') {
        window.mnGameDownloaderDetectBlocker(true).then((blocked) => {
            if (blocked) {
                window.mnGameDownloaderShowBlockerNotice();
                return;
            }
            startGameDownloaderDownload();
        });
        return;
    }
    startGameDownloaderDownload();
}

function startGameDownloaderDownload() {
    if (downloadModal) {
        downloadModal.classList.add('active');
        document.body.style.overflow = 'hidden';

        const downloadUrl = "https://github.com/mnzonex/MN-Game-Downloader/releases/latest/download/MN-Game-Downloader-Setup.exe";
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.setAttribute('download', '');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

/**
 * Closes the download success modal
 */
function closeDownloadModal() {
    if (downloadModal) {
        downloadModal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close modal when clicking the overlay background
if (downloadModal) {
    downloadModal.addEventListener('click', (e) => {
        if (e.target === downloadModal) {
            closeDownloadModal();
        }
    });
}

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeDownloadModal();
    }
});


/* ============================================
   4. SCROLL REVEAL ANIMATIONS
   ============================================ */

/**
 * Intersection Observer for scroll-triggered animations
 * Elements with class 'reveal' will animate in when they enter viewport
 */
const revealElements = document.querySelectorAll('.reveal');

if (revealElements.length > 0) {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                // Optional: stop observing after reveal for performance
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));
}


/* ============================================
   5. SMOOTH SCROLL FOR ANCHOR LINKS
   ============================================ */

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;

        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            e.preventDefault();
            const navbarHeight = navbar ? navbar.offsetHeight : 0;
            const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - navbarHeight - 20;

            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    });
});


/* ============================================
   6. CONTACT FORM HANDLER
   ============================================ */

const contactForm = document.getElementById('contactForm');

if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Get form data
        const formData = new FormData(this);
        const name = formData.get('name');
        const email = formData.get('email');
        const subject = formData.get('subject');
        const message = formData.get('message');

        // Construct WhatsApp message
        const whatsappMessage = encodeURIComponent(
            `*New Contact Form Message*\n\n` +
            `*Name:* ${name}\n` +
            `*Email:* ${email}\n` +
            `*Subject:* ${subject}\n` +
            `*Message:* ${message}`
        );

        // Redirect to WhatsApp with pre-filled message
        window.open(`https://wa.me/94776941748?text=${whatsappMessage}`, '_blank');

        // Show success feedback
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = '✅ Message Sent!';
        submitBtn.style.backgroundColor = '#059669';

        setTimeout(() => {
            submitBtn.textContent = originalText;
            submitBtn.style.backgroundColor = '';
            this.reset();
        }, 3000);
    });
}


/* ============================================
   7. COUNTER ANIMATION FOR STATS
   ============================================ */

/**
 * Animates stat numbers counting up when they enter the viewport
 */
const statNumbers = document.querySelectorAll('.stat-number');

if (statNumbers.length > 0) {
    const statsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const text = el.textContent;

                // Extract number and suffix (e.g., "10K+" -> 10, "K+")
                const match = text.match(/^([\d.]+)(.*)$/);
                if (match) {
                    const targetNum = parseFloat(match[1]);
                    const suffix = match[2];
                    let current = 0;
                    const increment = targetNum / 50;
                    const duration = 1500;
                    const stepTime = duration / 50;

                    const counter = setInterval(() => {
                        current += increment;
                        if (current >= targetNum) {
                            current = targetNum;
                            clearInterval(counter);
                        }

                        // Format: keep decimal if original had it
                        if (targetNum % 1 !== 0) {
                            el.textContent = current.toFixed(1) + suffix;
                        } else {
                            el.textContent = Math.floor(current) + suffix;
                        }
                    }, stepTime);
                }

                statsObserver.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    statNumbers.forEach(el => statsObserver.observe(el));
}


/* ============================================
   8. LOADING STATE
   ============================================ */

// Add a subtle page load animation
window.addEventListener('load', () => {
    document.body.classList.add('loaded');
});

/* =========================================
   Donation Page - Copy Binance ID
========================================= */
function copyBinanceId() {
    const copyInput = document.getElementById('binanceId');
    const copyBtn = document.getElementById('copyBtn');
    
    if (copyInput && copyBtn) {
        copyInput.select();
        copyInput.setSelectionRange(0, 99999); /* For mobile devices */
        
        navigator.clipboard.writeText(copyInput.value).then(() => {
            const originalText = copyBtn.innerText;
            copyBtn.innerText = '✓ Copied!';
            copyBtn.classList.add('success');
            
            setTimeout(() => {
                copyBtn.innerText = originalText;
                copyBtn.classList.remove('success');
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    }
}


/* ============================================
   9. LATEST RELEASE DETAILS
   ============================================ */

// Read the latest stable app release instead of keeping a version in website HTML.
// The download buttons continue using GitHub's stable /releases/latest/download URL.
async function loadLatestReleaseDetails() {
    const versionElements = document.querySelectorAll('[data-latest-version]');
    const sizeElements = document.querySelectorAll('[data-installer-size]');
    if (!versionElements.length && !sizeElements.length) return;

    try {
        const response = await fetch(
            'https://api.github.com/repos/mnzonex/MN-Game-Downloader/releases/latest',
            { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' }
        );
        if (!response.ok) throw new Error(`GitHub Releases API returned ${response.status}`);

        const release = await response.json();
        const version = release.tag_name || release.name || 'Latest release';
        versionElements.forEach((element) => { element.textContent = version; });

        const installer = Array.isArray(release.assets)
            ? release.assets.find((asset) => asset.name === 'MN-Game-Downloader-Setup.exe')
            : null;

        if (installer && Number.isFinite(installer.size)) {
            const sizeMb = Math.max(1, Math.round(installer.size / (1024 * 1024)));
            sizeElements.forEach((element) => { element.textContent = `${sizeMb} MB`; });
        } else {
            sizeElements.forEach((element) => { element.textContent = 'See latest release'; });
        }
    } catch (error) {
        // Do not display an outdated hard-coded version if the API is temporarily unavailable.
        versionElements.forEach((element) => { element.textContent = 'Latest release'; });
        sizeElements.forEach((element) => { element.textContent = 'See GitHub Releases'; });
        console.warn('[MN Game Downloader] Could not load latest release details:', error);
    }
}

// Sum GitHub Release downloads for Windows installer EXE assets only.
// Update on page load and every five minutes; updater metadata and blockmaps are excluded.
async function loadTotalDownloads() {
    const countElements = document.querySelectorAll('[data-total-downloads]');
    if (!countElements.length) return;

    const releasesUrl = 'https://api.github.com/repos/mnzonex/MN-Game-Downloader/releases?per_page=100';
    const refreshInterval = 5 * 60 * 1000;
    let lastCheckedAt = 0;
    let isLoading = false;

    function getNextPage(linkHeader) {
        if (!linkHeader) return null;
        const match = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
        return match ? match[1] : null;
    }

    async function fetchReleasePages(url, releases = []) {
        const response = await fetch(url, {
            headers: { Accept: 'application/vnd.github+json' },
            cache: 'no-store'
        });
        if (!response.ok) {
            throw new Error(`GitHub release history returned ${response.status}`);
        }

        const nextPage = getNextPage(response.headers.get('Link'));
        const page = await response.json();
        if (Array.isArray(page)) releases.push(...page);
        return nextPage ? fetchReleasePages(nextPage, releases) : releases;
    }

    async function refresh(force = false) {
        if (isLoading || (!force && Date.now() - lastCheckedAt < refreshInterval)) return;
        isLoading = true;

        try {
            const releases = await fetchReleasePages(releasesUrl);
            const total = releases.reduce((releaseTotal, release) => {
                if (!release || release.draft) return releaseTotal;
                const assets = Array.isArray(release.assets) ? release.assets : [];
                return releaseTotal + assets.reduce((assetTotal, asset) => {
                    const name = String(asset.name || '').toLowerCase();
                    if (!name.endsWith('.exe')) return assetTotal;
                    const count = Number(asset.download_count);
                    return assetTotal + (Number.isFinite(count) ? Math.max(0, count) : 0);
                }, 0);
            }, 0);

            countElements.forEach((element) => {
                element.textContent = total.toLocaleString('en-US');
                element.title = 'Total GitHub release installer downloads. Refreshed every 5 minutes.';
            });
        } catch (error) {
            // Keep the last successful total visible if GitHub is temporarily unavailable.
            console.warn('[MN Game Downloader] Could not load total download count:', error);
        } finally {
            lastCheckedAt = Date.now();
            isLoading = false;
        }
    }

    refresh(true);
    window.setInterval(() => refresh(false), refreshInterval);
    window.addEventListener('focus', () => refresh(false));
}

loadLatestReleaseDetails();
loadTotalDownloads();


/* MN Game Downloader blocker detection: cosmetic bait + same-origin resource probe. */
(function initGameDownloaderBlockerNotice() {
    const bypassKey = 'mnGameDownloaderBlockerNoticeBypass';
    let probes = [];
    let overlay = null;
    let detectionPromise = null;
    let lastDetectionAt = 0;
    let lastDetectionValue = false;

    function isBypassed() {
        try { return window.sessionStorage.getItem(bypassKey) === '1'; }
        catch (error) { return false; }
    }
    function setBypassed(value) {
        try {
            if (value) window.sessionStorage.setItem(bypassKey, '1');
            else window.sessionStorage.removeItem(bypassKey);
        } catch (error) {}
    }

    function addProbes() {
        if (!document.body || probes.length) return;
        const definitions = [
            { cls: 'adsbox' }, { cls: 'ad-placement' }, { cls: 'ad-banner' },
            { cls: 'ad-container' }, { cls: 'ad-wrapper' }, { cls: 'ad-slot' },
            { cls: 'ad-unit' }, { cls: 'adsbygoogle' }, { cls: 'advertisement' },
            { cls: 'banner-ad' }, { cls: 'sponsored-content' },
            { id: 'ad-banner' }, { id: 'google_ads_iframe' },
            { id: 'google_ads_frame' }, { id: 'ad-container' }
        ];
        definitions.forEach((definition) => {
            const element = document.createElement('div');
            if (definition.cls) element.className = definition.cls;
            if (definition.id) element.id = definition.id;
            element.setAttribute('aria-hidden', 'true');
            element.textContent = 'Advertisement';
            element.style.cssText =
                'position:absolute!important;left:-10000px!important;top:0!important;' +
                'width:24px!important;min-width:24px!important;height:24px!important;' +
                'min-height:24px!important;display:block!important;visibility:visible!important;' +
                'opacity:1!important;overflow:hidden!important;pointer-events:none!important;';
            document.body.appendChild(element);
            probes.push(element);
        });
    }

    function hasBlockedProbe() {
        return probes.some((element) => {
            if (!document.documentElement.contains(element)) return true;
            const style = window.getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return style.display === 'none' || style.visibility === 'hidden' ||
                Number(style.opacity) === 0 || element.offsetWidth < 2 ||
                element.offsetHeight < 2 || rect.width < 2 || rect.height < 2 ||
                element.getClientRects().length === 0;
        });
    }

    function detectBlocker(force = false) {
        if (isBypassed()) return Promise.resolve(false);
        if (detectionPromise) return detectionPromise;
        if (!force && lastDetectionAt && Date.now() - lastDetectionAt < 10000) {
            return Promise.resolve(lastDetectionValue);
        }
        addProbes();
        detectionPromise = new Promise((resolve) => {
            const script = document.createElement('script');
            let finished = false;
            window.__mnGameDownloaderAdsProbeLoaded = false;
            function finish(blocked) {
                if (finished) return;
                finished = true;
                script.onload = null;
                script.onerror = null;
                if (script.parentNode) script.parentNode.removeChild(script);
                const result = !!blocked || hasBlockedProbe();
                lastDetectionValue = result;
                lastDetectionAt = Date.now();
                resolve(result);
            }
            script.async = true;
            script.src = '/ads.js?probe=' + Date.now();
            script.onload = () => {
                window.setTimeout(() => {
                    finish(window.__mnGameDownloaderAdsProbeLoaded !== true);
                }, 500);
            };
            script.onerror = () => finish(true);
            document.head.appendChild(script);
            window.setTimeout(() => {
                finish(window.__mnGameDownloaderAdsProbeLoaded !== true);
            }, 1800);
        }).then((result) => {
            detectionPromise = null;
            return result;
        });
        return detectionPromise;
    }

    function closeNotice() {
        if (overlay) overlay.hidden = true;
    }

    window.mnGameDownloaderDetectBlocker = detectBlocker;
    window.mnGameDownloaderShowBlockerNotice = function () {
        if (!document.body) return;
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'mngd-blocker-backdrop';
            overlay.innerHTML =
                '<section class="mngd-blocker-dialog" role="dialog" aria-modal="true" aria-labelledby="mngd-blocker-title">' +
                    '<button class="mngd-blocker-close" type="button" aria-label="Close notice">×</button>' +
                    '<div class="mngd-blocker-icon" aria-hidden="true">🛡️</div>' +
                    '<p class="mngd-blocker-kicker">DOWNLOAD NOTICE</p>' +
                    '<h2 id="mngd-blocker-title">An ad blocker may be active</h2>' +
                    '<p class="mngd-blocker-copy">MN Game Downloader detected that your browser may be filtering advertising-related page resources. The installer download is hosted separately, but allowing this website can help its page resources load correctly.</p>' +
                    '<div class="mngd-blocker-steps" hidden>' +
                        '<strong>How to allow MN Game Downloader</strong>' +
                        '<ol><li>Open the Extensions icon beside your browser address bar.</li>' +
                        '<li>Find your ad blocker and pause it for <b>mngamedownloader.vercel.app</b>, or add this site to its allowlist.</li>' +
                        '<li>Return here and press <b>Retry</b>.</li></ol>' +
                        '<p>On Chrome or Edge, use the Extensions menu. In Firefox, open Extensions and change the blocker’s site permission.</p>' +
                    '</div>' +
                    '<div class="mngd-blocker-actions">' +
                        '<button class="mngd-blocker-button mngd-blocker-help" type="button" aria-expanded="false">How to disable</button>' +
                        '<button class="mngd-blocker-button mngd-blocker-retry" type="button">Retry</button>' +
                    '</div>' +
                    '<button class="mngd-blocker-continue" type="button">Continue to website anyway</button>' +
                    '<p class="mngd-blocker-footnote">Detection varies by browser and blocker. A privacy filter can sometimes trigger this notice too.</p>' +
                '</section>';
            document.body.appendChild(overlay);
            const closeButton = overlay.querySelector('.mngd-blocker-close');
            const helpButton = overlay.querySelector('.mngd-blocker-help');
            const steps = overlay.querySelector('.mngd-blocker-steps');
            closeButton.addEventListener('click', closeNotice);
            helpButton.addEventListener('click', () => {
                steps.hidden = !steps.hidden;
                helpButton.setAttribute('aria-expanded', String(!steps.hidden));
                helpButton.textContent = steps.hidden ? 'How to disable' : 'Hide instructions';
            });
            overlay.querySelector('.mngd-blocker-retry').addEventListener('click', () => {
                setBypassed(false);
                window.location.reload();
            });
            overlay.querySelector('.mngd-blocker-continue').addEventListener('click', () => {
                setBypassed(true);
                closeNotice();
            });
            overlay.addEventListener('click', (event) => {
                if (event.target === overlay) closeNotice();
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && overlay && !overlay.hidden) closeNotice();
            });
        }
        overlay.hidden = false;
    };

    document.addEventListener('click', (event) => {
        let target = event.target;
        if (target && target.nodeType === 3) target = target.parentElement;
        const link = target && target.closest ? target.closest('a[href]') : null;
        if (!link || !/github\.com\/mnzonex\/MN-Game-Downloader\/releases\/latest\/download\/MN-Game-Downloader-Setup\.exe/i.test(link.href)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.stopImmediatePropagation) event.stopImmediatePropagation();
        detectBlocker(true).then((blocked) => {
            if (blocked) window.mnGameDownloaderShowBlockerNotice();
            else window.location.href = link.href;
        });
    }, true);

    window.setTimeout(() => {
        detectBlocker(false).then((blocked) => {
            if (blocked) window.mnGameDownloaderShowBlockerNotice();
        });
    }, 350);
})();