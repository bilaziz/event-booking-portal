// CLASS
class Event {
  constructor(id, name, category, date, totalSeats, price) {
    this.id = id;
    this.name = name;
    this.category = category;
    this.date = date;
    this.totalSeats = totalSeats;
    this.availableSeats = totalSeats;
    this.price = price;
  }

  bookSeats(count) {
    if (this.availableSeats >= count) {
      this.availableSeats -= count;
      return true;
    }
    return false;
  }

  cancelSeats(count) {
    this.availableSeats += count;
  }
}

// PROTOTYPE
Event.prototype.isAvailable = function () {
  return this.availableSeats > 0;
};

// HELPERS
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(isoDate) {
  const safeIso = isoDate + "T00:00:00";
  const d = new Date(safeIso);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function showToast({ title, subtitle, durationMs = 2800 }) {
  const host = document.getElementById("toastHost");
  if (!host) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `
    <div class="toast-title">${escapeHtml(title)}</div>
    <div class="toast-subtitle">${escapeHtml(subtitle)}</div>
  `;

  host.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));

  window.setTimeout(() => {
    toast.classList.remove("show");
    window.setTimeout(() => toast.remove(), 200);
  }, durationMs);
}

// BOOKING
function Booking(id, userName, eventName, seats, totalCost) {
  this.id = id;
  this.userName = userName;
  this.eventName = eventName;
  this.seats = seats;
  this.totalCost = totalCost;
}

// DATA
const eventData = [
  new Event(1, "Music Night", "Music", "2026-04-15", 100, 45),
  new Event(2, "Tech Conference", "Technology", "2026-04-20", 200, 120),
  new Event(3, "Food Festival", "Food", "2026-05-01", 150, 25),
  new Event(4, "Startup Meetup", "Technology", "2026-05-10", 80, 35)
];

// FAKE API
function fetchEvents() {
  return new Promise((resolve) => {
    setTimeout(() => resolve(eventData), 1000);
  });
}

let events = [];
let bookings = [];

// Booking modal state
let bookingModalEventId = null;

// INIT
async function init() {
  try {
    events = await fetchEvents();
    renderEvents(events);
    updateDashboard();
    setupBookingModal();
  } catch (err) {
    alert("Error loading events");
  }
}
init();

function setupBookingModal() {
  const modal = document.getElementById("bookingModal");
  if (!modal) return; // Safety for unexpected markup changes

  const overlay = document.getElementById("bookingModalOverlay");
  const closeBtn = document.getElementById("bookingModalClose");
  const cancelBtn = document.getElementById("bookingCancelBtn");
  const form = document.getElementById("bookingForm");

  const nameInput = document.getElementById("bookingName");
  const seatsInput = document.getElementById("bookingSeats");
  const errorEl = document.getElementById("bookingError");

  function closeModal() {
    bookingModalEventId = null;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  function openModal(eventId) {
    bookingModalEventId = eventId;
    const event = events.find(e => e.id === eventId);

    document.getElementById("bookingModalEventName").innerText = event
      ? event.name
      : "Event";

    nameInput.value = "";
    seatsInput.value = "";
    errorEl.textContent = "";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    // Focus after paint for best UX
    setTimeout(() => nameInput.focus({ preventScroll: true }), 0);
  }

  function setError(message) {
    errorEl.textContent = message;
  }

  function confirmBooking() {
    if (bookingModalEventId == null) return;

    const name = nameInput.value.trim();
    const seats = parseInt(seatsInput.value, 10);

    if (!name) {
      setError("Please enter your name.");
      nameInput.focus();
      return;
    }

    if (!Number.isFinite(seats) || seats <= 0) {
      setError("Please enter a valid number of seats (1 or more).");
      seatsInput.focus();
      return;
    }

    const event = events.find(e => e.id === bookingModalEventId);
    if (!event) {
      setError("Event not found. Please try again.");
      return;
    }

    if (!event.bookSeats(seats)) {
      setError("Not enough seats left. Choose a smaller number.");
      seatsInput.focus();
      return;
    }

    const booking = new Booking(
      "BK-" + Date.now(),
      name,
      event.name,
      seats,
      seats * event.price
    );

    bookings.push(booking);

    closeModal();
    renderEvents(events);
    renderBookings();
    updateDashboard();

    showToast({
      title: "Ticket booked",
      subtitle: `Booking ID: ${booking.id}`,
    });
  }

  // Expose helpers for button clicks
  window.openBookingModal = openModal;
  window.closeBookingModal = closeModal;

  closeBtn.addEventListener("click", closeModal);
  cancelBtn.addEventListener("click", closeModal);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    confirmBooking();
  });
}

// RENDER EVENTS
function renderEvents(list) {
  const container = document.getElementById("eventList");
  container.innerHTML = "";

  if (!list || list.length === 0) {
    container.innerHTML =
      '<div class="empty-state">No events match your filters.</div>';
    return;
  }

  list.forEach(e => {
    const div = document.createElement("div");
    div.className = "event-card";

    const soldOut = e.availableSeats <= 0;

    div.innerHTML = `
      <div class="event-card-top">
        <div class="event-title">
          <h3>${escapeHtml(e.name)}</h3>
          <div class="badge">${escapeHtml(e.category)}</div>
        </div>
        <div class="event-price">₹${e.price}</div>
      </div>

      <div class="event-meta">
        <div class="meta-row">
          <span class="meta-label">Date</span>
          <span>${formatDate(e.date)}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Seats Left</span>
          <span>${e.availableSeats} / ${e.totalSeats}</span>
        </div>
      </div>

      <button class="primary-btn" onclick="bookTicket(${e.id})" ${
        soldOut ? "disabled" : ""
      }>
        ${soldOut ? "Sold Out" : "Book Now"}
      </button>
    `;

    container.appendChild(div);
  });
}

// BOOK
function bookTicket(eventId) {
  // Opens the modal (no more prompt-based UX)
  if (typeof window.openBookingModal === "function") {
    window.openBookingModal(eventId);
  }
}

// RENDER BOOKINGS
function renderBookings() {
  const container = document.getElementById("bookingList");
  container.innerHTML = "";

  if (!bookings || bookings.length === 0) {
    container.innerHTML =
      '<div class="empty-state">No bookings yet. Book a seat to get started.</div>';
    return;
  }

  // Show latest bookings first
  bookings
    .slice()
    .reverse()
    .forEach(b => {
      const div = document.createElement("div");
      div.className = "booking-card";

      div.innerHTML = `
        <div class="booking-row">
          <div>
            <div class="booking-id">${escapeHtml(b.id)}</div>
            <div class="booking-event">${escapeHtml(b.eventName)}</div>
          </div>
          <div class="booking-cost">₹${b.totalCost}</div>
        </div>

        <div class="booking-details">
          <span class="pill">Seats: ${b.seats}</span>
          <span class="pill subtle">${escapeHtml(b.userName)}</span>
        </div>

        <div class="booking-actions">
          <button class="link-btn" onclick="cancelBooking('${b.id}')">Cancel</button>
        </div>
      `;

      container.appendChild(div);
    });
}

// CANCEL
function cancelBooking(id) {
  try {
    const index = bookings.findIndex(b => b.id === id);
    if (index === -1) throw "Booking not found";

    const booking = bookings[index];

    const event = events.find(e => e.name === booking.eventName);
    event.cancelSeats(booking.seats);

    bookings.splice(index, 1);

    renderEvents(events);
    renderBookings();
    updateDashboard();

  } catch (err) {
    alert(err);
  }
}

// DASHBOARD
function updateDashboard() {
  document.getElementById("totalEvents").innerText = events.length;
  document.getElementById("totalBookings").innerText = bookings.length;

  const totalSeats = bookings.reduce((sum, b) => sum + b.seats, 0);
  document.getElementById("totalSeats").innerText = totalSeats;

  const revenue = bookings.reduce((sum, b) => sum + b.totalCost, 0);
  document.getElementById("revenue").innerText = revenue;

  const count = {};
  bookings.forEach(b => {
    count[b.eventName] = (count[b.eventName] || 0) + b.seats;
  });

  let top = "-";
  if (Object.keys(count).length > 0) {
    top = Object.keys(count).reduce((a, b) =>
      count[a] > count[b] ? a : b
    );
  }

  document.getElementById("topEvent").innerText = top;
}

// SEARCH + FILTER
function filterEvents() {
  const text = document.getElementById("search").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const availableOnly = document.getElementById("availableOnly").checked;

  let filtered = events.filter(e =>
    e.name.toLowerCase().includes(text)
  );

  if (category !== "All") {
    filtered = filtered.filter(e => e.category === category);
  }

  if (availableOnly) {
    filtered = filtered.filter(e => e.availableSeats > 0);
  }

  renderEvents(filtered);
}

function searchEvents() {
  filterEvents();
}