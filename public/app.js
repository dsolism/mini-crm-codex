const leadForm = document.querySelector('#lead-form');
const formTitle = document.querySelector('#form-title');
const message = document.querySelector('#form-message');
const tableBody = document.querySelector('#leads-table-body');
const submitButton = document.querySelector('#submit-button');
const cancelEditButton = document.querySelector('#cancel-edit-button');
const leadSearch = document.querySelector('#lead-search');
const statusFilter = document.querySelector('#status-filter');
const visibleLeadsCount = document.querySelector('#visible-leads-count');
const totalLeadsStat = document.querySelector('#total-leads-stat');
const newLeadsStat = document.querySelector('#new-leads-stat');
const contactedLeadsStat = document.querySelector('#contacted-leads-stat');
const lostLeadsStat = document.querySelector('#lost-leads-stat');

let leadsCache = [];
let editingLeadId = null;

function setMessage(text, type) {
  message.textContent = text;
  message.className = type ? `message ${type}` : 'message';
}

async function getErrorMessage(response, fallback) {
  try {
    const result = await response.json();
    return result.error || fallback;
  } catch (error) {
    return fallback;
  }
}

function getStatusLabel(status) {
  const labels = {
    new: 'Nuevo',
    nuevo: 'Nuevo',
    contacted: 'Contactado',
    contactado: 'Contactado',
    lost: 'Perdido',
    perdido: 'Perdido'
  };

  return labels[status] || status || '-';
}

function getStatusKey(status) {
  const keys = {
    new: 'nuevo',
    nuevo: 'nuevo',
    contacted: 'contactado',
    contactado: 'contactado',
    lost: 'perdido',
    perdido: 'perdido'
  };

  return keys[status] || 'desconocido';
}

function updateVisibleLeadsCount(count) {
  visibleLeadsCount.textContent = `${count} ${count === 1 ? 'lead visible' : 'leads visibles'}`;
}

function updateLeadStats() {
  const stats = leadsCache.reduce((counts, lead) => {
    const statusKey = getStatusKey(lead.status);

    if (statusKey === 'nuevo' || statusKey === 'contactado' || statusKey === 'perdido') {
      counts[statusKey] += 1;
    }

    return counts;
  }, {
    nuevo: 0,
    contactado: 0,
    perdido: 0
  });

  totalLeadsStat.textContent = leadsCache.length;
  newLeadsStat.textContent = stats.nuevo;
  contactedLeadsStat.textContent = stats.contactado;
  lostLeadsStat.textContent = stats.perdido;
}

function getFilteredLeads() {
  const searchTerm = leadSearch.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  return leadsCache.filter((lead) => {
    const matchesSearch = !searchTerm
      || (lead.name || '').toLowerCase().includes(searchTerm)
      || (lead.email || '').toLowerCase().includes(searchTerm);
    const matchesStatus = selectedStatus === 'todos' || getStatusKey(lead.status) === selectedStatus;

    return matchesSearch && matchesStatus;
  });
}

function applyFilters() {
  renderLeads(getFilteredLeads());
}

function resetFormMode() {
  editingLeadId = null;
  leadForm.reset();
  formTitle.textContent = 'Añadir lead';
  submitButton.textContent = 'Guardar lead';
  cancelEditButton.hidden = true;
}

function fillFormForEdit(lead) {
  editingLeadId = lead.id;
  leadForm.elements.name.value = lead.name || '';
  leadForm.elements.email.value = lead.email || '';
  leadForm.elements.source.value = lead.source || '';
  leadForm.elements.status.value = getStatusKey(lead.status) === 'desconocido' ? 'nuevo' : getStatusKey(lead.status);
  formTitle.textContent = `Editar lead #${lead.id}`;
  submitButton.textContent = 'Guardar cambios';
  cancelEditButton.hidden = false;
  setMessage('Modifica los datos y guarda los cambios.', '');
  leadForm.elements.name.focus();
}

function renderLeads(leads) {
  tableBody.innerHTML = '';
  updateVisibleLeadsCount(leads.length);

  if (leads.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6">No hay leads visibles.</td></tr>';
    return;
  }

  leads.forEach((lead) => {
    const row = document.createElement('tr');
    const values = [lead.id, lead.name, lead.email, lead.source || '-'];

    values.forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.appendChild(cell);
    });

    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    statusBadge.className = `status-badge status-${getStatusKey(lead.status)}`;
    statusBadge.textContent = getStatusLabel(lead.status);
    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'table-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'table-button';
    editButton.textContent = 'Editar';
    editButton.addEventListener('click', () => fillFormForEdit(lead));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'table-button danger-button';
    deleteButton.textContent = 'Eliminar';
    deleteButton.addEventListener('click', () => deleteLead(lead.id));

    actions.append(editButton, deleteButton);
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);

    tableBody.appendChild(row);
  });
}

async function loadLeads() {
  try {
    const response = await fetch('/leads');

    if (!response.ok) {
      throw new Error('No se pudieron cargar los leads.');
    }

    const result = await response.json();
    leadsCache = result.data || [];
    updateLeadStats();
    applyFilters();
  } catch (error) {
    leadsCache = [];
    updateLeadStats();
    updateVisibleLeadsCount(0);
    tableBody.innerHTML = '<tr><td colspan="6">Error al cargar los leads.</td></tr>';
  }
}

async function deleteLead(leadId) {
  setMessage('', '');

  try {
    const response = await fetch(`/leads/${leadId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response, 'No se pudo eliminar el lead.'));
    }

    if (editingLeadId === leadId) {
      resetFormMode();
    }

    setMessage('Lead eliminado correctamente.', 'success');
    await loadLeads();
  } catch (error) {
    setMessage(error.message, 'error');
  }
}

leadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('', '');

  const formData = new FormData(leadForm);
  const lead = {
    name: formData.get('name').trim(),
    email: formData.get('email').trim(),
    source: formData.get('source').trim(),
    status: formData.get('status')
  };

  try {
    const isEditing = editingLeadId !== null;
    const response = await fetch(isEditing ? `/leads/${editingLeadId}` : '/leads', {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(lead)
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response, isEditing ? 'No se pudo actualizar el lead.' : 'No se pudo crear el lead.'));
    }

    resetFormMode();
    setMessage(isEditing ? 'Lead actualizado correctamente.' : 'Lead creado correctamente.', 'success');
    await loadLeads();
  } catch (error) {
    setMessage(error.message, 'error');
  }
});

cancelEditButton.addEventListener('click', () => {
  resetFormMode();
  setMessage('', '');
});

leadSearch.addEventListener('input', applyFilters);
statusFilter.addEventListener('change', applyFilters);

loadLeads();
