// GameMonetize ads integration for "Run Witch Run" (Construct 3 export, worker mode).
// Loaded before the C3 runtime so it can observe runtime -> DOM messages.
(function () {
	"use strict";

	const CONFIG = {
		gameId: "1wbzg7j5gb9tylzaec80kj73bqoliwyk",   // <-- replace with the GameMonetize game id
		showPreroll: false,            // ad as soon as the SDK is ready, before any play
		showOnGameStart: false,        // ad when a run starts (play / restart button)
		showOnGameOver: true,          // ad when the player dies
		minSecondsBetweenAds: 60,      // client-side guard on top of GameMonetize's own limit
		maxAdSeconds: 60               // failsafe: resume the game if no resume event arrives
	};

	let audioContext = null;
	let isPaused = false;
	let adPending = false;
	let lastAdTime = -Infinity;
	let resumeTimer = -1;
	let adTimer = -1;

	function now() {
		return Date.now() / 1000;
	}

	// --- pausing --------------------------------------------------------
	// The runtime lives in a worker; making the document look hidden makes
	// Construct pause ticking and suspend audio, which is what ads need.
	function setDocumentHidden(hidden) {
		Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
		Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
		document.dispatchEvent(new Event("visibilitychange"));
		window.dispatchEvent(new Event(hidden ? "blur" : "focus"));
	}

	function pauseGame() {
		if (isPaused) return;
		isPaused = true;
		setDocumentHidden(true);
		if (audioContext && audioContext.state === "running") audioContext.suspend();
		if (resumeTimer !== -1) clearTimeout(resumeTimer);
		resumeTimer = setTimeout(resumeGame, CONFIG.maxAdSeconds * 1000);
	}

	function resumeGame() {
		if (resumeTimer !== -1) {
			clearTimeout(resumeTimer);
			resumeTimer = -1;
		}
		if (adTimer !== -1) {
			clearTimeout(adTimer);
			adTimer = -1;
		}
		adPending = false;
		if (!isPaused) return;
		isPaused = false;
		setDocumentHidden(false);
		if (audioContext && audioContext.state === "suspended") audioContext.resume();
	}

	const NativeAudioContext = window.AudioContext || window.webkitAudioContext;
	if (NativeAudioContext) {
		const Patched = function (...args) {
			const ctx = new NativeAudioContext(...args);
			audioContext = ctx;
			return ctx;
		};
		Patched.prototype = NativeAudioContext.prototype;
		window.AudioContext = Patched;
		if (window.webkitAudioContext) window.webkitAudioContext = Patched;
	}

	// --- showing ads ----------------------------------------------------
	function showAd(reason) {
		if (adPending) return;
		if (!window.sdk || typeof window.sdk.showBanner !== "function") return;
		if (now() - lastAdTime < CONFIG.minSecondsBetweenAds) return;
		// The game is paused on SDK_GAME_PAUSE, i.e. only once an ad really
		// starts, so a request that returns no ad never freezes gameplay.
		adPending = true;
		lastAdTime = now();
		if (adTimer !== -1) clearTimeout(adTimer);
		adTimer = setTimeout(resumeGame, CONFIG.maxAdSeconds * 1000);
		try {
			window.sdk.showBanner();
		} catch (err) {
			console.warn("[ads] showBanner failed (" + reason + "):", err);
			resumeGame();
		}
	}

	// --- game events ----------------------------------------------------
	// The runtime plays its sounds through the DOM audio component, so those
	// messages double as game signals: "game" starts with a run, "game-over"
	// plays when the player dies.
	function onRuntimeMessage(data) {
		if (!data || data.type !== "event" || data.component !== "audio" || data.handler !== "play") return;
		const sound = data.data && data.data.originalUrl;
		if (sound === "game" && CONFIG.showOnGameStart) showAd("game-start");
		else if (sound === "game-over" && CONFIG.showOnGameOver) showAd("game-over");
	}

	function watchPort(fn) {
		if (typeof fn !== "function") return fn;
		return function (e) {
			try {
				onRuntimeMessage(e.data);
			} catch (err) {
				console.warn("[ads] message hook error:", err);
			}
			return fn.apply(this, arguments);
		};
	}

	const portAddEventListener = MessagePort.prototype.addEventListener;
	MessagePort.prototype.addEventListener = function (type, fn, opts) {
		return portAddEventListener.call(this, type, type === "message" ? watchPort(fn) : fn, opts);
	};
	const onmessageDesc = Object.getOwnPropertyDescriptor(MessagePort.prototype, "onmessage");
	Object.defineProperty(MessagePort.prototype, "onmessage", {
		configurable: true,
		enumerable: onmessageDesc.enumerable,
		get: onmessageDesc.get,
		set(fn) { onmessageDesc.set.call(this, watchPort(fn)); }
	});

	// --- GameMonetize SDK ------------------------------------------------
	window.SDK_OPTIONS = {
		gameId: CONFIG.gameId,
		onEvent(event) {
			switch (event.name) {
				case "SDK_READY":
					if (CONFIG.showPreroll) showAd("preroll");
					break;
				case "SDK_GAME_PAUSE":
					pauseGame();
					break;
				case "SDK_GAME_START":
					resumeGame();
					break;
				case "SDK_ERROR":
				case "AD_ERROR":
				case "SDK_READY_FAIL":
					resumeGame();
					break;
			}
		}
	};

	(function (doc, tag, id) {
		const first = doc.getElementsByTagName(tag)[0];
		if (doc.getElementById(id)) return;
		const script = doc.createElement(tag);
		script.id = id;
		script.src = "https://api.gamemonetize.com/sdk.js";
		first.parentNode.insertBefore(script, first);
	})(document, "script", "gamemonetize-sdk");
})();
