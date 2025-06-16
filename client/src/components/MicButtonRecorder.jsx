import React, { useState, useRef } from "react";
import { FaMicrophone, FaStop } from "react-icons/fa";

const MicButtonRecorder = ({ onAudioRecorded }) => {
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState("Click the mic to start recording");
  const mediaRecorderRef = useRef(null);
  const chunks = useRef([]);
  const [audioURL, setAudioURL] = useState(null);

  const toggleRecording = async () => {
    if (!recording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        chunks.current = [];

        mediaRecorderRef.current.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.current.push(e.data);
        };

        mediaRecorderRef.current.onstop = () => {
          const blob = new Blob(chunks.current, { type: "audio/webm" });
          const url = URL.createObjectURL(blob);
          setAudioURL(url); // Set URL for preview
          onAudioRecorded(blob); // Pass blob up
          setStatus("Recording stopped. You can play it below.");
        };

        mediaRecorderRef.current.start();
        setRecording(true);
        setAudioURL(null); // Clear previous
        setStatus("Recording...");
      } catch (err) {
        console.error("Microphone access denied:", err);
        setStatus("Mic access denied");
      }
    } else {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="flex items-center gap-4 mt-2 text-black">
      <button
        type="button"
        onClick={toggleRecording}
        className={`p-4 rounded-full shadow-lg transition-transform duration-300 hover:scale-110 ${
          recording ? "bg-red-600 animate-pulse" : "bg-green-600"
        }`}
        title={recording ? "Stop Recording" : "Start Recording"}
      >
        {recording ? (
          <FaStop className="text-white text-xl" />
        ) : (
          <FaMicrophone className="text-white text-xl" />
        )}
      </button>
      <p className="text-gray-500 text-sm">{status}</p>
      {audioURL && (
        <audio controls className="mt-2 w-full">
          <source src={audioURL} type="audio/webm" />
          Your browser does not support the audio element.
        </audio>
      )}
    </div>
  );
};

export default MicButtonRecorder;
