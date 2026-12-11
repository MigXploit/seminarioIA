document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'patitas_felices_citas_v1';

  const filterButtons = document.querySelectorAll('[data-filter]');
  const serviceItems = document.querySelectorAll('.service-item');
  const selectServiceButtons = document.querySelectorAll('.select-service-btn');
  const appointmentForm = document.getElementById('appointmentForm');
  const appointmentsList = document.getElementById('appointmentsList');
  const appointmentsCount = document.getElementById('appointmentsCount');
  const appointmentDateInput = document.getElementById('appointmentDate');
  const serviceSelect = document.getElementById('service');
  const ownerNameInput = document.getElementById('ownerName');
  const navbarCollapse = document.getElementById('navbarNav');
  const toastEl = document.getElementById('liveToast');
  const toastMessage = document.getElementById('toastMessage');

  const formatLocalDateISO = (dateObj) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const addDaysISO = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return formatLocalDateISO(date);
  };

  const formatDisplayDate = (isoDate) => {
    if (!isoDate || !isoDate.includes('-')) return isoDate;
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  };

  const showToast = (message) => {
    if (!toastEl || !toastMessage) return;
    toastMessage.textContent = message;
    if (typeof bootstrap !== 'undefined' && bootstrap.Toast) {
      const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3200 });
      toast.show();
    }
  };

  const loadAppointments = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const seeded = [
          {
            id: 'seed-1',
            ownerName: 'Carlos Méndez',
            ownerPhone: '55 4123 7890',
            petName: 'Luna',
            petType: 'Gato',
            service: 'Vacunación y Desparasitación',
            date: addDaysISO(1),
            time: '10:30',
            notes: 'Refuerzo anual de vacuna triple felina.'
          },
          {
            id: 'seed-2',
            ownerName: 'Ana López',
            ownerPhone: '55 8392 1044',
            petName: 'Toby',
            petType: 'Perro',
            service: 'Consulta General',
            date: addDaysISO(2),
            time: '16:00',
            notes: ''
          }
        ];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveAppointments = (appointments) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
    } catch {
      // Storage unavailable (e.g. private mode quota) - keep in-memory state working
    }
  };

  let appointments = loadAppointments();

  const createMetaRow = (iconClass, text) => {
    const row = document.createElement('div');
    row.className = 'd-flex align-items-center gap-2 small text-secondary';

    const icon = document.createElement('i');
    icon.className = `bi ${iconClass} text-vet`;

    const span = document.createElement('span');
    span.textContent = text;

    row.append(icon, span);
    return row;
  };

  const renderAppointments = () => {
    if (!appointmentsList || !appointmentsCount) return;

    const sorted = [...appointments].sort((a, b) => {
      const aKey = `${a.date} ${a.time}`;
      const bKey = `${b.date} ${b.time}`;
      return aKey.localeCompare(bKey);
    });

    appointmentsCount.textContent = String(sorted.length);
    appointmentsList.replaceChildren();

    if (sorted.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'text-center py-4 px-3 border rounded-3 bg-white text-secondary';

      const icon = document.createElement('i');
      icon.className = 'bi bi-calendar2-x fs-2 d-block mb-2 text-vet';

      const text = document.createElement('p');
      text.className = 'small mb-0';
      text.textContent = 'No hay citas programadas. Usa el formulario para agendar la primera.';

      empty.append(icon, text);
      appointmentsList.appendChild(empty);
      return;
    }

    sorted.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'card border-0 shadow-sm rounded-3 appointment-card';

      const body = document.createElement('div');
      body.className = 'card-body p-3';

      const header = document.createElement('div');
      header.className = 'd-flex justify-content-between align-items-start gap-2 mb-2';

      const titleGroup = document.createElement('div');
      const petTitle = document.createElement('h4');
      petTitle.className = 'h6 fw-bold mb-0';
      petTitle.textContent = `${item.petName} (${item.petType})`;

      const serviceBadge = document.createElement('span');
      serviceBadge.className = 'badge bg-vet-soft text-vet rounded-pill mt-1';
      serviceBadge.textContent = item.service;

      titleGroup.append(petTitle, serviceBadge);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-sm btn-outline-danger rounded-pill cancel-appointment-btn';
      cancelBtn.dataset.id = item.id;
      cancelBtn.setAttribute('aria-label', `Cancelar cita de ${item.petName}`);
      cancelBtn.textContent = 'Cancelar';

      header.append(titleGroup, cancelBtn);

      const meta = document.createElement('div');
      meta.className = 'd-flex flex-column gap-1';
      meta.append(
        createMetaRow('bi-person', `${item.ownerName} · ${item.ownerPhone}`),
        createMetaRow('bi-calendar-event', `${formatDisplayDate(item.date)} a las ${item.time}`)
      );

      body.append(header, meta);

      if (item.notes && item.notes.trim() !== '') {
        const notesEl = document.createElement('p');
        notesEl.className = 'small text-secondary mt-2 mb-0 appointment-notes';
        notesEl.textContent = item.notes.trim();
        body.appendChild(notesEl);
      }

      card.appendChild(body);
      appointmentsList.appendChild(card);
    });
  };

  // Set minimum appointment date to today (local time)
  if (appointmentDateInput) {
    appointmentDateInput.min = formatLocalDateISO(new Date());
  }

  // Category filter buttons
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selectedFilter = btn.dataset.filter;

      filterButtons.forEach((otherBtn) => {
        const isCurrent = otherBtn === btn;
        otherBtn.classList.toggle('active', isCurrent);
        otherBtn.classList.toggle('btn-vet', isCurrent);
        otherBtn.classList.toggle('btn-outline-vet', !isCurrent);
      });

      serviceItems.forEach((item) => {
        const matches = selectedFilter === 'all' || item.dataset.category === selectedFilter;
        item.classList.toggle('d-none', !matches);
      });
    });
  });

  // Pre-fill service when clicking a service card button
  selectServiceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const chosenService = btn.dataset.service;
      if (serviceSelect && chosenService) {
        serviceSelect.value = chosenService;
      }
      const citasSection = document.getElementById('citas');
      if (citasSection) {
        citasSection.scrollIntoView({ behavior: 'smooth' });
      }
      if (ownerNameInput) {
        ownerNameInput.focus({ preventScroll: true });
      }
    });
  });

  // Handle appointment form submission
  if (appointmentForm) {
    appointmentForm.addEventListener('submit', (event) => {
      event.preventDefault();
      event.stopPropagation();

      if (!appointmentForm.checkValidity()) {
        appointmentForm.classList.add('was-validated');
        return;
      }

      const newAppointment = {
        id: String(Date.now()),
        ownerName: document.getElementById('ownerName').value.trim(),
        ownerPhone: document.getElementById('ownerPhone').value.trim(),
        petName: document.getElementById('petName').value.trim(),
        petType: document.getElementById('petType').value,
        service: document.getElementById('service').value,
        date: document.getElementById('appointmentDate').value,
        time: document.getElementById('appointmentTime').value,
        notes: document.getElementById('notes').value.trim()
      };

      appointments.push(newAppointment);
      saveAppointments(appointments);
      renderAppointments();

      appointmentForm.reset();
      appointmentForm.classList.remove('was-validated');
      showToast(`Cita confirmada para ${newAppointment.petName}.`);
    });
  }

  // Handle cancelling an appointment
  if (appointmentsList) {
    appointmentsList.addEventListener('click', (event) => {
      const cancelBtn = event.target.closest('.cancel-appointment-btn');
      if (!cancelBtn) return;

      const targetId = cancelBtn.dataset.id;
      const targetAppointment = appointments.find((item) => item.id === targetId);
      appointments = appointments.filter((item) => item.id !== targetId);
      saveAppointments(appointments);
      renderAppointments();

      if (targetAppointment) {
        showToast(`Cita de ${targetAppointment.petName} cancelada.`);
      }
    });
  }

  // Collapse mobile navbar after clicking a link
  if (navbarCollapse) {
    navbarCollapse.querySelectorAll('.nav-link, .btn').forEach((link) => {
      link.addEventListener('click', () => {
        if (typeof bootstrap !== 'undefined' && bootstrap.Collapse) {
          const instance = bootstrap.Collapse.getInstance(navbarCollapse);
          if (instance) {
            instance.hide();
          }
        }
      });
    });
  }

  renderAppointments();
});
