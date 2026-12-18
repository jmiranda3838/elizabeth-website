/**
 * Contact Form Validation & Sending
 *
 * Validates the form, then posts it to Web3Forms (the form's `action`), which
 * emails the message to the owner of the access key in contact.astro. The
 * "sent" notice appears only when Web3Forms confirms success; on any failure
 * the visitor keeps what they typed and is pointed to email or phone.
 */
(function () {
  "use strict";

  var contactForm = document.getElementById("contact-form");
  if (!contactForm) return;

  // Without these the browser posts the form itself, with its own validation,
  // exactly as it does when JavaScript is off.
  if (!window.fetch || !window.FormData || !window.Promise) return;

  var notice = document.getElementById("form-notice");
  var status = document.getElementById("form-status");
  var submitBtn = contactForm.querySelector('button[type="submit"]');
  var submitLabel = submitBtn ? submitBtn.textContent : "";
  var sending = false;

  var sentMessage =
    "Thank you for reaching out. Your message has been sent, and I\u2019ll be in touch " +
    "within one business day.";
  var failedMessage =
    "I\u2019m sorry, your message didn\u2019t go through. Please email " +
    '<a href="mailto:elizabetharmstrongtherapy@gmail.com">' +
    "elizabetharmstrongtherapy@gmail.com</a> or call " +
    '<a href="tel:+19494443899">(949) 444-3899</a>, and I\u2019ll respond ' +
    "within one business day.";

  function showNotice(html) {
    if (!notice) return;
    notice.innerHTML = html;
    notice.hidden = false;
    notice.setAttribute("tabindex", "-1");
    if (notice.focus) notice.focus();
    if (notice.scrollIntoView) notice.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // aria-disabled, not disabled: a disabled button would drop keyboard focus.
  // The `sending` flag is what stops a second send. The hidden status line
  // tells screen-reader users that something is happening.
  function setSending(on) {
    sending = on;
    if (status) status.textContent = on ? "Sending your message\u2026" : "";
    if (!submitBtn) return;
    if (on) submitBtn.setAttribute("aria-disabled", "true");
    else submitBtn.removeAttribute("aria-disabled");
    submitBtn.textContent = on ? "Sending\u2026" : submitLabel;
  }

  // What Elizabeth reads in the email: plain labels, in a sensible order.
  function buildPayload() {
    var value = function (id) {
      var el = contactForm.querySelector("#" + id);
      return el ? el.value.trim() : "";
    };
    var hidden = function (name) {
      var el = contactForm.querySelector('input[name="' + name + '"]');
      return el ? el.value : "";
    };
    var service = contactForm.querySelector("#service");
    var interest =
      service && service.value ? service.options[service.selectedIndex].text : "Not specified";

    var data = new FormData();
    data.append("access_key", hidden("access_key"));
    data.append("subject", hidden("subject"));
    data.append("from_name", hidden("from_name"));
    data.append("name", (value("first-name") + " " + value("last-name")).trim());
    data.append("email", value("email"));
    data.append("phone", value("phone") || "Not given");
    data.append("interested_in", interest);
    data.append("message", value("message"));
    data.append("agreed_to_email_reply", "Yes");
    return data;
  }

  // Our own messages replace the browser's validation bubbles. Set here, not
  // in the markup, so a visitor without JS still gets native validation.
  contactForm.noValidate = true;

  var messages = {
    "first-name": "Please enter your first name.",
    "last-name": "Please enter your last name.",
    email: "Please enter your email address.",
    message: "Please tell me a little about what brings you here.",
    privacy: "Please check this box to continue.",
  };
  var invalidEmailMessage = "Please enter a valid email address, like name@example.com.";

  // Shows (msg is a string) or clears (msg is falsy) a field's error: the
  // class and aria-invalid on the field, plus a visible message beneath it
  // tied to the field with aria-describedby.
  function setError(field, msg) {
    var errorId = field.id + "-error";
    var errorEl = document.getElementById(errorId);
    if (msg) {
      field.classList.add("error");
      field.setAttribute("aria-invalid", "true");
      if (!errorEl) {
        errorEl = document.createElement("p");
        errorEl.id = errorId;
        errorEl.className = "form-error";
        field.parentNode.appendChild(errorEl);
      }
      errorEl.textContent = msg;
      errorEl.hidden = false;
      field.setAttribute("aria-describedby", errorId);
    } else {
      field.classList.remove("error");
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
      if (errorEl) errorEl.hidden = true;
    }
  }

  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();

    var isValid = true;
    var requiredFields = contactForm.querySelectorAll("[required]");

    requiredFields.forEach(function (field) {
      var empty = field.type === "checkbox" ? !field.checked : !field.value.trim();
      setError(field, empty && (messages[field.id] || "Please fill in this field."));
      if (empty) isValid = false;
    });

    // Email format check
    var emailField = contactForm.querySelector("#email");
    if (emailField && emailField.value.trim()) {
      var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(emailField.value.trim())) {
        setError(emailField, invalidEmailMessage);
        isValid = false;
      }
    }

    if (!isValid) {
      var firstInvalid = contactForm.querySelector('[aria-invalid="true"]');
      if (firstInvalid && firstInvalid.focus) firstInvalid.focus();
      return;
    }

    if (sending) return;

    // A ticked spam trap means a bot filled the form: send nothing.
    var trap = contactForm.querySelector('input[name="botcheck"]');
    if (trap && trap.checked) return;

    if (notice) notice.hidden = true;
    setSending(true);

    // Give up after 15 seconds, so a stalled connection still ends with the
    // email-or-call fallback instead of an endless "Sending…".
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl
      ? setTimeout(function () {
          ctrl.abort();
        }, 15000)
      : null;

    fetch(contactForm.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: buildPayload(),
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (response) {
        return response.json().then(function (result) {
          return response.ok && result && result.success === true;
        });
      })
      .catch(function () {
        return false;
      })
      .then(function (sent) {
        if (timer) clearTimeout(timer);
        setSending(false);
        if (sent) contactForm.reset();
        showNotice(sent ? sentMessage : failedMessage);
      });
  });

  // Clear error state as the user corrects each field
  var formFields = contactForm.querySelectorAll(".form-input, .form-textarea, .form-checkbox");
  formFields.forEach(function (field) {
    var evt = field.type === "checkbox" ? "change" : "input";
    field.addEventListener(evt, function () {
      if (field.classList.contains("error")) setError(field, "");
    });
  });
})();
