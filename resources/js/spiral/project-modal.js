/*
| Populates and opens the native <dialog id="project-modal"> for a selected project.
*/
export function openProject(project, index, total) {
    const dialog = document.getElementById('project-modal');
    if (!project || !dialog) return;

    const number = String(index + 1).padStart(2, '0');
    const img = document.getElementById('modal-img');
    const placeholder = document.getElementById('modal-placeholder');
    const placeholderNote = document.getElementById('modal-placeholder-note');

    document.getElementById('modal-index').textContent = `${number} / ${total}`;
    document.getElementById('modal-title').textContent = project.title;
    document.getElementById('modal-year').textContent = project.year;
    document.getElementById('modal-stack').textContent = project.stack;
    document.getElementById('modal-desc').textContent = project.description;
    document.getElementById('modal-placeholder-number').textContent = number;

    const detailLink = document.getElementById('modal-view-detail');
    if (detailLink) {
        if (project.url) {
            detailLink.href = project.url;
            detailLink.classList.remove('hidden');
        } else {
            detailLink.classList.add('hidden');
        }
    }

    const showPlaceholder = (message) => {
        if (placeholderNote) placeholderNote.textContent = message;
        img.classList.add('hidden');
        placeholder.classList.remove('hidden');
    };

    if (!project.image) {
        img.removeAttribute('src');
        img.alt = '';
        showPlaceholder('Tangkapan layar belum tersedia');
        dialog.showModal();
        return;
    }

    img.onload = () => {
        img.classList.remove('hidden');
        placeholder.classList.add('hidden');
    };
    img.onerror = () => showPlaceholder('Gagal memuat tangkapan layar');
    img.alt = `Tangkapan layar ${project.title}`;
    showPlaceholder('Memuat tangkapan layar...');
    img.src = project.image;

    // Cached images may already be complete and will not fire onload again.
    if (img.complete && img.naturalWidth > 0) img.onload();

    dialog.showModal();
}
