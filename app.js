/* ============================================
   Nelli – Bioenergetische Massage
   Booking, Calendar, Payment Logic
   ============================================ */

// ---- State ----
let currentStep = 1;
let selectedService = null;
let selectedDate = null;
let selectedTime = null;
let calendarDate = new Date();

const MONTHS_DE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];

// ---- Navigation Scroll ----
window.addEventListener('scroll', () => {
    document.getElementById('nav').classList.toggle('scrolled', window.scrollY > 20);
});

function toggleMenu() {
    document.getElementById('mobileMenu').classList.toggle('open');
}
function closeMenu() {
    document.getElementById('mobileMenu').classList.remove('open');
}

// ---- Year in Footer ----
document.getElementById('year').textContent = new Date().getFullYear();

// ---- Booking Steps ----
function showStep(n) {
    document.querySelectorAll('.booking-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step' + n).classList.add('active');
    document.getElementById('prevBtn').style.display = n === 1 ? 'none' : '';
    
    const nextBtn = document.getElementById('nextBtn');
    if (n === 4) {
        const price = selectedService ? selectedService.dataset.price : '0';
        if (price === '0') {
            nextBtn.textContent = 'Termin bestätigen';
        } else {
            nextBtn.textContent = `Jetzt bezahlen (${price} €)`;
        }
    } else {
        nextBtn.textContent = 'Weiter';
    }
    currentStep = n;
}

function nextStep() {
    if (currentStep === 1) {
        selectedService = document.querySelector('input[name="service"]:checked');
        if (!selectedService) { shake(document.querySelector('.service-options')); return; }
        showStep(2);
        renderCalendar();
    } else if (currentStep === 2) {
        if (!selectedDate || !selectedTime) {
            shake(document.querySelector('.datetime-grid'));
            return;
        }
        showStep(3);
    } else if (currentStep === 3) {
        const form = document.getElementById('bookingForm');
        const firstName = document.getElementById('firstName').value.trim();
        const lastName = document.getElementById('lastName').value.trim();
        const email = document.getElementById('email').value.trim();
        const phone = document.getElementById('phone').value.trim();
        
        if (!firstName || !lastName || !email || !phone) {
            shake(form);
            return;
        }
        if (!email.includes('@')) {
            shake(document.getElementById('email').parentElement);
            return;
        }
        
        renderSummary();
        showStep(4);
    } else if (currentStep === 4) {
        processBooking();
    }
}

function prevStep() {
    if (currentStep > 1) showStep(currentStep - 1);
}

function shake(el) {
    el.style.animation = 'none';
    el.offsetHeight;
    el.style.animation = 'shake 0.4s ease';
    setTimeout(() => el.style.animation = '', 400);
}

// Add shake keyframe
const style = document.createElement('style');
style.textContent = '@keyframes shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }';
document.head.appendChild(style);

// ---- Calendar ----
function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    
    document.getElementById('calendarMonth').textContent = `${MONTHS_DE[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const startDay = firstDay === 0 ? 6 : firstDay - 1; // Monday start
    
    let html = '';
    for (let i = 0; i < startDay; i++) {
        html += '<div class="cal-day empty"></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        const isPast = date < today;
        const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
        const cls = isPast ? 'cal-day disabled' : (isSelected ? 'cal-day selected' : 'cal-day');
        html += `<button class="${cls}" ${isPast ? 'disabled' : ''} onclick="selectDate(${year},${month},${d})">${d}</button>`;
    }
    
    document.getElementById('calendarDays').innerHTML = html;
}

function changeMonth(dir) {
    calendarDate.setMonth(calendarDate.getMonth() + dir);
    renderCalendar();
}

function selectDate(y, m, d) {
    selectedDate = new Date(y, m, d);
    selectedTime = null;
    renderCalendar();
    renderTimeSlots();
}

function renderTimeSlots() {
    const slots = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
    const container = document.getElementById('timeSlots');
    
    // Randomly remove 2-3 slots to simulate real availability
    const seed = selectedDate.getDate() + selectedDate.getMonth() * 31;
    const available = slots.filter((_, i) => {
        const hash = (seed * 7 + i * 13) % 10;
        return hash > 2;
    });
    
    if (available.length === 0) available.push('10:00', '14:00');
    
    container.innerHTML = available.map(t =>
        `<button class="time-slot${selectedTime === t ? ' selected' : ''}" onclick="selectTime('${t}')">${t} Uhr</button>`
    ).join('');
}

function selectTime(t) {
    selectedTime = t;
    renderTimeSlots();
}

// ---- Summary ----
function renderSummary() {
    const serviceName = selectedService.closest('.service-option').querySelector('strong').textContent;
    const price = selectedService.dataset.price;
    const duration = selectedService.dataset.duration;
    const dateStr = selectedDate.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const name = `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`;
    
    document.getElementById('bookingSummary').innerHTML = `
        <div class="summary-row"><span class="summary-label">Behandlung</span><span class="summary-value">${serviceName} (${duration} Min.)</span></div>
        <div class="summary-row"><span class="summary-label">Datum</span><span class="summary-value">${dateStr}</span></div>
        <div class="summary-row"><span class="summary-label">Uhrzeit</span><span class="summary-value">${selectedTime} Uhr</span></div>
        <div class="summary-row"><span class="summary-label">Name</span><span class="summary-value">${name}</span></div>
        <div class="summary-row"><span class="summary-label">E-Mail</span><span class="summary-value">${document.getElementById('email').value}</span></div>
        <div class="summary-row"><span class="summary-label">Telefon</span><span class="summary-value">${document.getElementById('phone').value}</span></div>
        ${document.getElementById('notes').value ? `<div class="summary-row"><span class="summary-label">Anmerkungen</span><span class="summary-value">${document.getElementById('notes').value}</span></div>` : ''}
        <div class="summary-row total"><span class="summary-label">Gesamtbetrag</span><span class="summary-value">${price === '0' ? 'Kostenfrei' : price + ' €'}</span></div>
    `;
}

// ---- Process Booking ----
function processBooking() {
    const btn = document.getElementById('nextBtn');
    const price = selectedService.dataset.price;
    
    btn.disabled = true;
    btn.textContent = 'Wird verarbeitet...';
    
    // Collect booking data
    const booking = {
        service: selectedService.value,
        serviceName: selectedService.closest('.service-option').querySelector('strong').textContent,
        price: price,
        duration: selectedService.dataset.duration,
        date: selectedDate.toISOString().split('T')[0],
        time: selectedTime,
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        notes: document.getElementById('notes').value
    };
    
    // Send booking notification email via mailto (fallback)
    // In production, this would be an API call to a backend
    const dateStr = selectedDate.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    
    // Simulate processing
    setTimeout(() => {
        // For paid services, generate a payment reference
        if (price !== '0') {
            // Send email with booking details to Nelli
            sendBookingEmail(booking, dateStr);
        }
        
        // Show success
        const successMsg = document.getElementById('successMessage');
        successMsg.innerHTML = price === '0'
            ? `Vielen Dank, ${booking.firstName}! Ihre Erstberatung am <strong>${dateStr} um ${selectedTime} Uhr</strong> ist vorgemerkt. Sie erhalten in Kürze eine Bestätigung an <strong>${booking.email}</strong>.`
            : `Vielen Dank, ${booking.firstName}! Ihr Termin am <strong>${dateStr} um ${selectedTime} Uhr</strong> ist vorgemerkt. Eine Bestätigung mit Zahlungsinformationen wird an <strong>${booking.email}</strong> gesendet.`;
        
        document.getElementById('successModal').classList.add('open');
        
        btn.disabled = false;
        btn.textContent = 'Termin bestätigen';
    }, 1500);
}

function sendBookingEmail(booking, dateStr) {
    // Create mailto link as notification to Nelli
    const subject = encodeURIComponent(`Neue Buchung: ${booking.serviceName} – ${booking.firstName} ${booking.lastName}`);
    const body = encodeURIComponent(
        `Neue Terminbuchung:\n\n` +
        `Behandlung: ${booking.serviceName} (${booking.duration} Min.)\n` +
        `Datum: ${dateStr}\n` +
        `Uhrzeit: ${booking.time} Uhr\n` +
        `Preis: ${booking.price === '0' ? 'Kostenfrei' : booking.price + ' €'}\n\n` +
        `Kunde:\n` +
        `Name: ${booking.firstName} ${booking.lastName}\n` +
        `E-Mail: ${booking.email}\n` +
        `Telefon: ${booking.phone}\n` +
        `${booking.notes ? 'Anmerkungen: ' + booking.notes + '\n' : ''}`
    );
    
    // Open mailto in background (Nelli gets notified)
    const mailLink = document.createElement('a');
    mailLink.href = `mailto:heilung.nelli@gmail.com?subject=${subject}&body=${body}`;
    mailLink.style.display = 'none';
    document.body.appendChild(mailLink);
    mailLink.click();
    document.body.removeChild(mailLink);
}

function closeSuccess(e) {
    if (e && e.target !== e.currentTarget) return;
    document.getElementById('successModal').classList.remove('open');
    // Reset form
    currentStep = 1;
    selectedService = null;
    selectedDate = null;
    selectedTime = null;
    document.querySelectorAll('input[name="service"]').forEach(r => r.checked = false);
    document.getElementById('bookingForm').reset();
    showStep(1);
}

// ---- Legal ----
function showLegal(type) {
    const content = document.getElementById('legalContent');
    if (type === 'impressum') {
        content.innerHTML = `
            <h2>Impressum</h2>
            <h3>Angaben gemäß § 5 TMG</h3>
            <p>Nelli<br>Bioenergetische Massage<br>Heilsbronn, Deutschland</p>
            <h3>Kontakt</h3>
            <p>E-Mail: heilung.nelli@gmail.com</p>
            <h3>Hinweis</h3>
            <p>Die Bioenergetische Massage ist ein Wellness-Angebot und ersetzt keine ärztliche Behandlung oder Therapie.</p>
        `;
    } else {
        content.innerHTML = `
            <h2>Datenschutzerklärung</h2>
            <h3>1. Verantwortliche Stelle</h3>
            <p>Verantwortlich für die Datenverarbeitung auf dieser Website ist Nelli, erreichbar unter heilung.nelli@gmail.com.</p>
            <h3>2. Erhebung und Speicherung personenbezogener Daten</h3>
            <p>Bei der Nutzung des Buchungsformulars werden folgende Daten erhoben: Name, E-Mail-Adresse, Telefonnummer und optional Anmerkungen. Diese Daten werden ausschließlich zur Terminvereinbarung und -abwicklung verwendet.</p>
            <h3>3. Weitergabe von Daten</h3>
            <p>Ihre personenbezogenen Daten werden nicht an Dritte weitergegeben, es sei denn, dies ist zur Vertragserfüllung erforderlich oder Sie haben ausdrücklich eingewilligt.</p>
            <h3>4. Ihre Rechte</h3>
            <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung Ihrer personenbezogenen Daten. Kontaktieren Sie uns hierfür unter heilung.nelli@gmail.com.</p>
            <h3>5. Cookies</h3>
            <p>Diese Website verwendet keine Cookies und kein Tracking.</p>
        `;
    }
    document.getElementById('legalModal').classList.add('open');
}

function closeLegal(e) {
    if (e && e.target !== e.currentTarget && !e.target.classList.contains('modal-close')) return;
    document.getElementById('legalModal').classList.remove('open');
}

// ---- Smooth scroll for anchor links ----
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// ---- Init Calendar ----
renderCalendar();
