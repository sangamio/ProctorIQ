
let submitting = false;
let warnings = 0;
let screenStream = null;
let cameraStream = null;
let monitoringStarted = false;
let entireScreen = false;
let alertTimer;
let fullscreenEntered = false;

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
        "Camera and shared-screen screenshots may be saved for admin review. Close private windows before sharing. The exam timer is running.";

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

                entireScreen =
                    track.getSettings().displaySurface === "monitor";

                if (!entireScreen) {
                    throw new Error("Please select Entire Screen");
                }

                screenVideo.srcObject = screenStream;
                await screenVideo.play();

            } else {
                entireScreen = false;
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

            btn.textContent = "Monitoring Active";

            notice.textContent = supportsScreenShare
                ? "Camera and screen sharing enabled."
                : "Camera monitoring enabled. Screen sharing is not supported on this device.";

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
        notice.textContent = "Monitoring stopped. Enable permissions again.";
    }
});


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


async function logEvent(type) {
    if (submitting || !monitoringStarted || !type) return;

    const now = Date.now();

    if (now - (lastEvents[type] || 0) < 2000) return;

    lastEvents[type] = now;
    warnings++;

    const data = new FormData();

    data.append("event_type", type);
    data.append("exam_id", EXAM_ID);

    if (type === "tab_switch" && entireScreen) {
    await new Promise(resolve => setTimeout(resolve, 400));
}

    if (submitting || !monitoringStarted) return;

    let source = null;

    if (type === "tab_switch") {
        source = entireScreen
        ? screenVideo
        : document.getElementById("webcam");

    } else if (!["camera_stopped", "screen_share_stopped"].includes(type)) {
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

        if (!response.ok) throw new Error("Logging failed");

        showAlert(type.replace(/_/g, " ").toUpperCase());

    } catch (error) {
        console.error(error);
        showAlert("Activity could not be saved");
    }
}


function showAlert(msg) {
    const box = document.getElementById("camAlert");

    box.textContent = "⚠ " + msg;
    box.classList.remove("d-none");

    clearTimeout(alertTimer);

    alertTimer = setTimeout(() => {
        box.classList.add("d-none");
    }, 4000);
}


function stopProctoring() {
    monitoringStarted = false;
    entireScreen = false;

    screenStream?.getTracks().forEach(track => track.stop());
    cameraStream?.getTracks().forEach(track => track.stop());

    screenStream = null;
    cameraStream = null;
    screenVideo.srcObject = null;

    const video = document.getElementById("webcam");

    if (video) video.srcObject = null;
}


document.addEventListener("visibilitychange", () => {
    if (document.hidden) logEvent("tab_switch");
});


document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) {
        fullscreenEntered = true;
    } else if (fullscreenEntered) {
        logEvent("fullscreen_exit");
    }
});


["copy", "paste"].forEach(type => {
    document.addEventListener(type, e => {
        if (!monitoringStarted) return;

        e.preventDefault();
        logEvent("copy_paste");
    });
});


document.addEventListener("contextmenu", e => {
    if (monitoringStarted) e.preventDefault();
});


window.addEventListener("pagehide", stopProctoring);