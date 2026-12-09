/*
| Native <dialog> wiring. showModal() gives focus trapping, Escape to close,
| and focus return to the opener; this file only adds open/close buttons,
| backdrop clicks, and the copy-email action.
*/

export function initDialogs() {
    document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.getElementById(btn.dataset.openDialog)?.showModal();
        });
    });

    document.querySelectorAll('dialog').forEach((dialog) => {
        dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
            btn.addEventListener('click', () => dialog.close());
        });

        // Clicks on the backdrop land on the <dialog> itself, not its content.
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) dialog.close();
        });
    });

    initCopyEmail();
}

function initCopyEmail() {
    const btn = document.getElementById('btn-copy-email');
    if (!btn) return;

    const label = document.getElementById('copy-email-label');
    const status = document.getElementById('copy-email-status');
    const email = btn.dataset.email;
    let timer;

    const report = (text) => {
        label.textContent = text;
        status.textContent = text;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            label.textContent = 'Salin Email';
            status.textContent = '';
        }, 2000);
    };

    btn.addEventListener('click', async () => {
        try {
            await copyText(email);
            report('Email Disalin');
        } catch {
            report('Gagal menyalin, salin manual');
        }
    });
}

// The Clipboard API needs a secure context; plain http (e.g. a local .test domain) falls back to execCommand.
async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('copy failed');
}
