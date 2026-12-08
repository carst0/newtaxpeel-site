(function () {
  var forms = document.querySelectorAll("form[data-intake]");
  forms.forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = form.querySelector("[data-intake-status]");
      var error = form.querySelector("[data-intake-error]");
      var button = form.querySelector("button[type=submit]");
      var label = button ? button.textContent : "";
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
      if (status) {
        status.hidden = true;
        status.textContent = "";
      }
      if (button) {
        button.disabled = true;
        button.textContent = "Sending…";
      }
      var data = new FormData(form);
      var file = data.get("file");
      var hasFile = file && typeof file === "object" && typeof file.size === "number" && file.size > 0;
      var request;
      if (hasFile) {
        request = fetch(form.action, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });
      } else {
        var payload = {};
        data.forEach(function (value, key) {
          if (typeof value === "string") payload[key] = value;
        });
        request = fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
      }
      request
        .then(function (res) {
          return res.json().catch(function () {
            return null;
          }).then(function (body) {
            return { res: res, body: body };
          });
        })
        .then(function (result) {
          var body = result.body;
          if (!result.res.ok || !body || body.ok !== true || !body.reference) {
            var message = body && typeof body.error === "string" ? body.error : "Something went wrong. Email hello@taxpeel.co.";
            throw new Error(message);
          }
          form.reset();
          if (!status) return;
          status.hidden = false;
          var lead = document.createElement("p");
          lead.className = "font-semibold text-ink";
          lead.textContent = body.message + " Reference " + body.reference + ".";
          status.appendChild(lead);
          if (body.email === "not configured") {
            var note = document.createElement("p");
            note.className = "mt-2 font-mono text-[12px]";
            note.textContent = "Email is not configured on this deployment. The request was accepted for preview.";
            status.appendChild(note);
          }
          if (Array.isArray(body.nextSteps) && body.nextSteps.length) {
            var list = document.createElement("ol");
            list.className = "mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft";
            body.nextSteps.forEach(function (step) {
              var item = document.createElement("li");
              item.textContent = step;
              list.appendChild(item);
            });
            status.appendChild(list);
          }
        })
        .catch(function (err) {
          if (error) {
            error.hidden = false;
            error.textContent = err && err.message ? err.message : "Can't reach TaxPeel right now. Email hello@taxpeel.co.";
          }
        })
        .finally(function () {
          if (button) {
            button.disabled = false;
            button.textContent = label;
          }
        });
    });
  });
})();
