import React,{ useState } from "react";

export default function Geolocation() {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);
    const [manualInput, setManualInput] = useState(false);
    const [manualLat, setManualLat] = useState("");
    const [manualLng, setManualLng] = useState("");

    const getLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser");
            return;
        }

        setError("Requesting location...");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation({
                    lat: position.coords.latitude.toFixed(6),
                    lng: position.coords.longitude.toFixed(6),
                    accuracy: position.coords.accuracy.toFixed(1) + " meters",
                    timestamp: new Date(position.timestamp).toLocaleString(),
                    source: "Browser Geolocation",
                });
                setError(null);
            },
            (err) => {
                setError("Error: " + err.message);
                setManualInput(true);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    const submitManualLocation = () => {
        if (!manualLat || !manualLng) {
            setError("Please enter valid latitude and longitude");
            return;
        }
        setLocation({
            lat: parseFloat(manualLat).toFixed(6),
            lng: parseFloat(manualLng).toFixed(6),
            accuracy: "N/A",
            timestamp: new Date().toLocaleString(),
            source: "Manual Entry",
        });
        setError(null);
    };

    return (
        <div className="max-w-2xl mx-auto p-6 bg-gray-100 rounded-lg shadow-md">
            <h1 className="text-2xl font-bold">Geolocation Demo</h1>
            <p className="text-gray-700">Click the button to get your location.</p>
            <div className="mt-4">
                <button
                    className="bg-green-600 text-white px-4 py-2 rounded mr-2"
                    onClick={getLocation}
                >
                    Get My Location
                </button>
                <button
                    className="bg-gray-600 text-white px-4 py-2 rounded"
                    onClick={() => setManualInput(true)}
                >
                    Enter Manually
                </button>
            </div>

            {error && <p className="mt-4 text-red-600">{error}</p>}

            {manualInput && (
                <div className="mt-4 p-4 bg-gray-200 rounded">
                    <h3 className="font-semibold">Enter Coordinates Manually</h3>
                    <input
                        type="text"
                        placeholder="Latitude"
                        value={manualLat}
                        onChange={(e) => setManualLat(e.target.value)}
                        className="border p-2 mr-2 rounded"
                    />
                    <input
                        type="text"
                        placeholder="Longitude"
                        value={manualLng}
                        onChange={(e) => setManualLng(e.target.value)}
                        className="border p-2 rounded"
                    />
                    <button
                        className="bg-blue-600 text-white px-4 py-2 rounded ml-2"
                        onClick={submitManualLocation}
                    >
                        Submit
                    </button>
                </div>
            )}

            {location && (
                <div className="mt-6 p-4 bg-white rounded shadow">
                    <h3 className="font-semibold">Location Details</h3>
                    <p><strong>Latitude:</strong> {location.lat}</p>
                    <p><strong>Longitude:</strong> {location.lng}</p>
                    <p><strong>Accuracy:</strong> {location.accuracy}</p>
                    <p><strong>Source:</strong> {location.source}</p>
                    <p><strong>Timestamp:</strong> {location.timestamp}</p>
                </div>
            )}

            {location && (
                <div className="mt-4 w-full h-64 border rounded overflow-hidden">
                    <iframe
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        scrolling="no"
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.lng - 0.01}%2C${location.lat - 0.01}%2C${location.lng + 0.01}%2C${location.lat + 0.01}&layer=mapnik&marker=${location.lat}%2C${location.lng}`}
                    ></iframe>
                </div>
            )}
        </div>
    );
}
