"use strict";

const map = document.querySelector(".map");
const inspector = document.querySelector(".inspector");
const platformButtons = Array.from(map.querySelectorAll("[data-platform]"));
const platformPanels = Array.from(inspector.querySelectorAll(".platform-detail"));
const compact = window.matchMedia("(max-width: 46rem)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const returnButton = document.createElement("button");
returnButton.type = "button";
returnButton.className = "mobile-return";
returnButton.textContent = "Back to selected platform";
inspector.append(returnButton);

let selectedPlatform = platformButtons[0];
for (const button of platformButtons) {
  button.addEventListener("click", () => {
    selectedPlatform = button;
    for (const node of platformButtons) {
      node.setAttribute("aria-pressed", String(node === button));
    }
    for (const panel of platformPanels) {
      panel.hidden = panel.id !== button.getAttribute("aria-controls");
    }
    map.classList.remove("is-active");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => map.classList.add("is-active"));
    });
    if (compact.matches) {
      const heading = inspector.querySelector(".platform-detail:not([hidden]) h3");
      heading.tabIndex = -1;
      inspector.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth" });
      heading.focus({ preventScroll: true });
    }
  });
}

returnButton.addEventListener("click", () => selectedPlatform.focus());

const walkthrough = document.querySelector(".walkthrough");
const stepButtons = Array.from(walkthrough.querySelectorAll("[data-step]"));
const stepPanels = Array.from(walkthrough.querySelectorAll("[data-example]"));
const previous = walkthrough.querySelector("[data-action=previous]");
const next = walkthrough.querySelector("[data-action=next]");
const play = walkthrough.querySelector("[data-action=play]");
let activeStep = 0;
let timer;

function setStep(index) {
  activeStep = index;
  stepButtons.forEach((button, position) => {
    if (position === index) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  });
  stepPanels.forEach((panel, position) => {
    panel.hidden = position !== index;
  });
  previous.disabled = index === 0;
  next.disabled = index === stepButtons.length - 1;
}

function stopPlayback() {
  window.clearInterval(timer);
  timer = undefined;
  play.setAttribute("aria-pressed", "false");
  play.textContent = "Play walkthrough";
}

function selectStep(index) {
  stopPlayback();
  setStep(index);
}

stepButtons.forEach((button, index) => {
  button.addEventListener("click", () => selectStep(index));
});
previous.addEventListener("click", () => selectStep(activeStep - 1));
next.addEventListener("click", () => selectStep(activeStep + 1));
play.addEventListener("click", () => {
  if (timer !== undefined) {
    stopPlayback();
    return;
  }
  if (activeStep === stepButtons.length - 1) setStep(0);
  play.setAttribute("aria-pressed", "true");
  play.textContent = "Pause walkthrough";
  timer = window.setInterval(() => {
    setStep(activeStep + 1);
    if (activeStep === stepButtons.length - 1) stopPlayback();
  }, 4300);
});
setStep(0);

const dataFlow = document.querySelector(".data-flow");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      dataFlow.classList.add("is-active");
      observer.disconnect();
    }
  }, { threshold: 0.25 });
  observer.observe(dataFlow);
}
