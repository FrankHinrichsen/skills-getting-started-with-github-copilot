document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      while (activitySelect.options.length > 1) {
        activitySelect.remove(1);
      }

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft}</span> spots left</p>
        `;
        const spotsLeftLabel = activityCard.querySelector(".spots-left");

        const participantsSection = document.createElement("details");
        participantsSection.className = "participants";

        const participantsSummary = document.createElement("summary");
        participantsSummary.textContent = `Participants (${details.participants.length})`;
        participantsSection.appendChild(participantsSummary);

        const participantsList = document.createElement("div");
        participantsList.className = "participant-list";
        if (details.participants.length > 0) {
          details.participants.forEach((email) => {
            const participantRow = document.createElement("div");
            participantRow.className = "participant-row";
            participantRow.dataset.email = email;

            const participantEmail = document.createElement("span");
            participantEmail.className = "participant-email";
            participantEmail.textContent = email;
            participantRow.appendChild(participantEmail);

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "participant-delete-button";
            deleteButton.setAttribute("aria-label", `Unregister ${email}`);
            deleteButton.title = `Unregister ${email}`;

            const deleteIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            deleteIcon.setAttribute("viewBox", "0 0 24 24");
            deleteIcon.setAttribute("aria-hidden", "true");
            deleteIcon.setAttribute("focusable", "false");
            const deleteIconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
            deleteIconPath.setAttribute(
              "d",
              "M3 6h18M8 6V4h8v2m2 0-1 14H7L6 6m4 4v7m4-7v7"
            );
            deleteIcon.appendChild(deleteIconPath);
            deleteButton.appendChild(deleteIcon);

            deleteButton.addEventListener("click", async () => {
              deleteButton.disabled = true;
              try {
                const response = await fetch(
                  `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
                  { method: "DELETE" }
                );
                const result = await response.json();

                if (!response.ok) {
                  throw new Error(result.detail || "Failed to unregister participant");
                }

                details.participants = details.participants.filter(
                  (participant) => participant !== email
                );
                participantsList.querySelectorAll(".participant-row").forEach((row) => {
                  if (row.dataset.email === email) {
                    row.remove();
                  }
                });
                participantsSummary.textContent = `Participants (${details.participants.length})`;
                spotsLeftLabel.textContent = String(
                  details.max_participants - details.participants.length
                );

                if (details.participants.length === 0) {
                  const emptyMessage = document.createElement("p");
                  emptyMessage.className = "empty-participants";
                  emptyMessage.textContent = "No participants yet";
                  participantsList.replaceWith(emptyMessage);
                }

                showMessage(result.message, "success");
              } catch (error) {
                showMessage(
                  error instanceof Error ? error.message : "Failed to unregister participant",
                  "error"
                );
                console.error("Error unregistering participant:", error);
                deleteButton.disabled = false;
              }
            });

            participantRow.appendChild(deleteButton);
            participantsList.appendChild(participantRow);
          });
          participantsSection.appendChild(participantsList);
        } else {
          const emptyMessage = document.createElement("p");
          emptyMessage.className = "empty-participants";
          emptyMessage.textContent = "No participants yet";
          participantsSection.appendChild(emptyMessage);
        }

        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        signupForm.reset();
        await fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }

    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
