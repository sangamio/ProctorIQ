let submitting = false;
let warnings = 0;
let screenStream = null;
let cameraStream = null;
let monitoringStarted = false;
let screenShared = false;
let alertTimer;
let fullscreenEntered = false;
let screenshotTimer = null;
let screenshotBusy = false;

const lastEvents = {};
const screenVideo = document.createElement("video");

screenVideo.muted = true;
screenVideo.playsInline = true;

document.addEventListener("DOMContentLoaded", () => {
    const video = document.getElementById("webcam");
    const form = document.getElementById("examForm");
    const btn = document.createElement("button");
    const notice = document.createElement("p");

    form.inert = true;

    notice.className = "small text-warning mt-3";

    notice.textContent =
        "During the exam, screenshots of your shared exam browser window may be saved every 5 seconds for admin review. Camera images may also be saved during activity events. Close private tabs before sharing.";

    btn.type = "button";
    btn.className = "btn btn-outline-info w-100 mt-2";
    btn.textContent = "Agree & Enable Monitoring";

    video.parentElement.after(notice, btn);

    btn.onclick = async () => {
        btn.disabled = true;

        try {
            const media = navigator.mediaDevices;

            if (!media || typeof media.getUserMedia !== "function") {
                throw new Error("Camera is not supported on this browser");
            }

            const supportsScreenShare =
                typeof media.getDisplayMedia === "function";

            let track = null;

            if (supportsScreenShare) {
                screenStream = await media.getDisplayMedia({
                    video: true,
                    audio: false
                });

                track = screenStream.getVideoTracks()[0];

                screenShared =
                    track.getSettings().displaySurface === "window";

                if (!screenShared) {
                    throw new Error(
                        "Please select your exam browser window"
                    );
                }

                screenVideo.srcObject = screenStream;
                await screenVideo.play();

            } else {
                screenShared = false;
            }

            cameraStream = await media.getUserMedia({
                video: {
                    facingMode: { ideal: "user" },
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                },
                audio: false
            });

            video.srcObject = cameraStream;
            await video.play();

            const cameraTrack = cameraStream.getVideoTracks()[0];

            if (
                submitting ||
                Date.now() >= deadline ||
                cameraTrack.readyState !== "live" ||
                (track && track.readyState !== "live")
            ) {
                throw new Error("Monitoring unavailable");
            }

            monitoringStarted = true;
            form.inert = false;

            // Automatic screenshot every 5 seconds

            if (screenShared) {
                clearInterval(screenshotTimer);

                screenshotTimer = setInterval(
                    saveScreenSnapshot,
                    5000
                );
            }

            btn.textContent = "Monitoring Active";

            notice.textContent = screenShared
                ? "Camera and shared-window screenshot monitoring active."
                : "Camera monitoring active. Screen sharing is unavailable on this device.";

            notice.className = "small text-success mt-3";

            if (track) {
                track.onended = () => {
                    monitoringStopped("screen_share_stopped");
                };
            }

            cameraTrack.onended = () => {
                monitoringStopped("camera_stopped");
            };

        } catch (error) {
            stopProctoring();

            btn.disabled = false;
            form.inert = true;

            showAlert(
                error.message || "Monitoring permission required"
            );
        }
    };

    function monitoringStopped(type) {
        if (submitting) return;

        logEvent(type);
        stopProctoring();

        form.inert = true;
        btn.disabled = false;
        btn.textContent = "Resume Monitoring";

        notice.className = "small text-warning mt-3";

        notice.textContent =
            "Monitoring stopped. Enable permissions again.";
    }
});


// Capture Screenshot

function capture(video) {
    if (!video || video.readyState < 2 || !video.videoWidth) {
        return null;
    }

    try {
        const canvas = document.createElement("canvas");

        canvas.width = Math.min(video.videoWidth, 1280);

        canvas.height = Math.round(
            video.videoHeight * canvas.width / video.videoWidth
        );

        canvas.getContext("2d").drawImage(
            video, 0, 0, canvas.width, canvas.height
        );

        return canvas.toDataURL("image/jpeg", 0.7);

    } catch {
        return null;
    }
}


// Automatic Screen Screenshot

async function saveScreenSnapshot() {
    if (
        submitting ||
        !monitoringStarted ||
        !screenShared ||
        screenshotBusy ||
        Date.now() >= deadline ||
        screenStream?.getVideoTracks()[0]?.readyState !== "live"
    ) return;

    const screenshot = capture(screenVideo);

    if (!screenshot) return;

    screenshotBusy = true;

    const data = new FormData();

    data.append("event_type", "screen_snapshot");
    data.append("exam_id", EXAM_ID);
    if (screenshot) {
    data.append("screenshot", screenshot);

    data.append(
        "screenshot_type",
        source === screenVideo ? "screen" : "webcam"
    );
}

    try {
        const response = await fetch(LOG_URL, {
            method: "POST",
            headers: {
                "X-CSRFToken": CSRF_TOKEN
            },
            body: data
        });

        if (!response.ok) {
            throw new Error("Screenshot save failed");
        }

    } catch (error) {
        console.error(error);

    } finally {
        screenshotBusy = false;
    }
}


// Activity Event Logging

async function logEvent(type) {
    if (
        submitting ||
        !monitoringStarted ||
        !type ||
        Date.now() >= deadline
    ) return;

    const now = Date.now();

    if (now - (lastEvents[type] || 0) < 2000) return;

    lastEvents[type] = now;
    warnings++;

    const data = new FormData();

    data.append("event_type", type);
    data.append("exam_id", EXAM_ID);

    if (type === "tab_switch" && screenShared) {
        await new Promise(
            resolve => setTimeout(resolve, 400)
        );
    }

    if (submitting || !monitoringStarted) return;

    let source = null;

    if (type === "tab_switch") {
        source = screenShared
            ? screenVideo
            : document.getElementById("webcam");

    } else if (
        !["camera_stopped", "screen_share_stopped"].includes(type)
    ) {
        source = document.getElementById("webcam");
    }

    const screenshot = capture(source);

    if (screenshot) {
        data.append("screenshot", screenshot);
    }

    try {
        const response = await fetch(LOG_URL, {
            method: "POST",
            headers: {
                "X-CSRFToken": CSRF_TOKEN
            },
            body: data
        });

        if (!response.ok) {
            throw new Error("Logging failed");
        }

        showAlert(
            type.replace(/_/g, " ").toUpperCase()
        );

    } catch (error) {
        console.error(error);
        showAlert("Activity could not be saved");
    }
}


// Activity Alert

function showAlert(msg) {
    const box = document.getElementById("camAlert");

    box.textContent = "⚠ " + msg;
    box.classList.remove("d-none");

    clearTimeout(alertTimer);

    alertTimer = setTimeout(() => {
        box.classList.add("d-none");
    }, 4000);
}


// Stop Monitoring

function stopProctoring() {
    clearInterval(screenshotTimer);
    screenshotTimer = null;

    monitoringStarted = false;
    screenShared = false;

    screenStream?.getTracks().forEach(
        track => track.stop()
    );

    cameraStream?.getTracks().forEach(
        track => track.stop()
    );

    screenStream = null;
    cameraStream = null;
    screenVideo.srcObject = null;

    const video = document.getElementById("webcam");

    if (video) video.srcObject = null;
}


// Tab Switch Detection

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        logEvent("tab_switch");
    }
});


// Fullscreen Exit Detection

document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) {
        fullscreenEntered = true;

    } else if (fullscreenEntered) {
        logEvent("fullscreen_exit");
    }
});


// Copy Paste Detection

["copy", "paste"].forEach(type => {
    document.addEventListener(type, e => {
        if (!monitoringStarted) return;

        e.preventDefault();
        logEvent("copy_paste");
    });
});


// Disable Right Click

document.addEventListener("contextmenu", e => {
    if (monitoringStarted) {
        e.preventDefault();
    }
});


// Stop Monitoring When Page Closes

window.addEventListener("pagehide", stopProctoring);