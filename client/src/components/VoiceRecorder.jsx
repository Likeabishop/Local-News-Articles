import React, { useState, useRef } from "react";

const VoiceRecorder = ({ onAudioRecorded }) => {
    const [recording, setRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const mediaRecorderRef = useRef(null);
    const audioChunks = useRef([]);
  
    const startRecording = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
  
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };
  
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/wav" });
        setAudioBlob(audioBlob);
        onAudioRecorded(audioBlob); // Send audio to parent component
        audioChunks.current = [];
      };
  
      mediaRecorderRef.current.start();
      setRecording(true);
    };
  
    const stopRecording = () => {
      mediaRecorderRef.current.stop();
      setRecording(false);
    };
  
    return (
      <div>
        <button type="button" onClick={startRecording} disabled={recording}>
            🎙️ Start Recording
        </button>
        <button type="button" onClick={stopRecording} disabled={!recording}>
            🛑 Stop Recording
        </button>

        {audioBlob && <audio controls src={URL.createObjectURL(audioBlob)} />}
      </div>
    );
  };
  
  export default VoiceRecorder;
  