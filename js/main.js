import { playEntrance, hideEntrance, showEntrance } from "./entrance.js";
import { getState, hideJournal, initJournal, setProfileName, showJournal } from "./app.js";

const welcomeForm = document.querySelector("#welcome-form");
const welcomeTitle = document.querySelector("#welcome-title");
const nameInput = document.querySelector("#reader-name");
const enterBtn = document.querySelector("#enter-btn");

function prepareWelcome() {
  const { profile } = getState();
  if (profile.name) {
    welcomeTitle.textContent = `歡迎返嚟，${profile.name}`;
    nameInput.value = profile.name;
    enterBtn.textContent = "進入書架";
  } else {
    welcomeTitle.textContent = "你叫咩名？";
    nameInput.value = "";
    enterBtn.textContent = "翻開這一頁";
  }
}

async function enterJournal(name) {
  setProfileName(name);
  await hideEntrance();
  showJournal();
}

welcomeForm.addEventListener("submit", (e) => {
  e.preventDefault();
  enterJournal(nameInput.value);
});

initJournal({
  onReplayIntro: async () => {
    hideJournal();
    showEntrance();
    prepareWelcome();
    await playEntrance({ returning: true, onReady: () => {} });
  },
});

prepareWelcome();

const already = getState().profile.hasSeenIntro;
if (already) {
  document.querySelector("#entrance").hidden = true;
  document.querySelector("#entrance").classList.add("is-hidden");
  showJournal();
} else {
  playEntrance({ returning: false, onReady: () => {} });
}
