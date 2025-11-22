document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('linkForm');
  const urlInput = document.getElementById('url');
  const codeInput = document.getElementById('customCode');
  const submitBtn = document.getElementById('submitBtn');
  const message = document.getElementById('message');
  const searchInput = document.getElementById('search');
  const tableBody = document.getElementById('linksTable');

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    message.textContent = '';
    message.className = '';
    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: urlInput.value, customCode: codeInput.value }),
    });
    if (res.ok) {
      message.textContent = 'Link created!';
      message.className = 'success';
      urlInput.value = '';
      codeInput.value = '';
      location.reload(); // Refresh to show new link
    } else {
      const err = await res.json();
      message.textContent = err.error;
    }
    submitBtn.disabled = false;
  });

  // Search
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase();
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach(row => {
      const code = row.cells[0].textContent.toLowerCase();
      const url = row.cells[1].textContent.toLowerCase();
      row.style.display = code.includes(query) || url.includes(query) ? '' : 'none';
    });
  });

  // Copy code
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('copy-btn')) {
      const code = e.target.dataset.code;
      navigator.clipboard.writeText(`${window.location.origin}/${code}`);
      alert('Copied to clipboard!');
    }
  });

  // Delete link
  document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-btn')) {
      const code = e.target.dataset.code;
      await fetch(`/api/links/${code}`, { method: 'DELETE' });
      location.reload();
    }
  });
});