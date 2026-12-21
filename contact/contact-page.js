// Contact page: copy the email address, and turn the message form into a ready-to-send email.
// GitHub Pages has no server, so the form opens the visitor's email app instead of sending.

const copyBtn = document.getElementById("copy-email");
const form = document.getElementById("composer");
const note = document.getElementById("form-note");
const EMAIL = copyBtn.dataset.email;
const NOTE_DEFAULT = note.textContent;

copyBtn.addEventListener("click", async () => {
  const label = copyBtn.textContent;
  try {
    await navigator.clipboard.writeText(EMAIL);
    copyBtn.textContent = "Copied!";
  } catch {
    copyBtn.textContent = EMAIL;            // clipboard blocked: show it so it can be copied by hand
  }
  setTimeout(() => (copyBtn.textContent = label), 2000);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fields = form.elements;            // (form.name would be the form's own name attribute)
  const name = fields.name.value.trim();
  const topic = fields.topic.value;
  const message = fields.message.value.trim();
  if (!message) {
    note.textContent = "Write a message first.";
    note.classList.add("error");
    fields.message.focus();
    return;
  }
  note.textContent = NOTE_DEFAULT;
  note.classList.remove("error");
  const subject = `Website: ${topic}${name ? ` (from ${name})` : ""}`;
  const body = name ? `${message}\n\n${name}` : message;
  window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
