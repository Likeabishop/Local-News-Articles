import { Tooltip } from "react-tooltip";
import React, { useState, useEffect } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../../components/ui/table";
import { Link, useNavigate } from "react-router-dom";
import NavMenu from "../../components/NavMenu";
import { jwtDecode } from 'jwt-decode';
import axios from "axios";
import moment from "moment";
import { FaFileAlt } from "react-icons/fa";
import swal from 'sweetalert2';
import {baseURL, WSURL} from "../../lib/useApi"
import { useWebSocket } from "../../hooks/useWebSockets"; 
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { useOutletContext } from 'react-router-dom';

const Journalist_Edit_Message = () => {
  useDocumentTitle('Review Post');

  const [messages, setMessages] = useState([]);
  const [decodedUser, setDecodedUser] = useState();
  const tokenString = localStorage.getItem('authTokens');
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [currentMessage, setCurrentMessage] = useState(null);
  const [updatedText, setUpdatedText] = useState("");
  const [updatedStatus, setUpdatedStatus] = useState("");
  const [journo, setJourno] = useState("");
  const [hoveredLocation, setHoveredLocation] = useState({});
  const [mapVisible, setMapVisible] = useState(false);
  const [mapCoordinates, setMapCoordinates] = useState({});
  const { messages: liveMessages, isConnected, sendMessage } = useWebSocket(`${WSURL}/posts/`);
  const { searchTerm } = useOutletContext();

  useEffect(() => {
    if (tokenString) {
      const tokens = JSON.parse(tokenString);
      if (tokens.access) {
        const decoded = jwtDecode(tokens.access);
        setDecodedUser(decoded);
      }
    }
    swal.fire({
            title: "Hover over the coordinates to see the location",
            icon: "info",
            toast: true,
            timer: 6000,
            position: 'top-right',
            timerProgressBar: true,
            showConfirmButton: false,
          });
        setTimeout(() => {
    swal.fire({
      title: "Click on the coordinates to see the location on the map",
      icon: "info",
      toast: true,
      timer: 6000,
      position: 'top-right',
      timerProgressBar: true,
      showConfirmButton: false,
    });
  }, 6200);
  }, [tokenString]);

  useEffect(() => {
    const fetchMessages = async () => {
      if (tokenString && decodedUser) {
        const tokens = JSON.parse(tokenString);
        try {
          const messageResponse = await axios.get(`${baseURL}/api/messages/`, {
            headers: { Authorization: `Bearer ${tokens.access}` }
          });

          const journalistResponse = await axios.get(`${baseURL}/api/journalists/`, {
            headers: { Authorization: `Bearer ${tokens.access}` }
          });

          if (Array.isArray(messageResponse.data)) {
  const sortedMessages = messageResponse.data.sort(
    (a, b) => new Date(b.created_date) - new Date(a.created_date)
  );
  setMessages(sortedMessages);
}

          setJourno(journalistResponse.data.find(journalist => 
            journalist.user === decodedUser.user_id
          ));
        } catch (error) {
          console.error("Error fetching posts:", error);
        }
      }
    };
    fetchMessages();
  }, [tokenString, decodedUser]);

  // Open modal for editing
  const openEditModal = (message) => {
    setCurrentMessage(message);
    setUpdatedText(message.content);
    setUpdatedStatus(message.status);
    setEditModalVisible(true);
  };

  // Handle message update
  const handleUpdateMessage = async (e) => { 
    e.preventDefault();
    if (!currentMessage) return;

    const allowedStatuses = ["Unverified", "Pending", "Verified"];
    const specialCharRegex = /^[a-zA-Z0-9\s.,!?'"()\-:;]+$/;

    if (!allowedStatuses.includes(updatedStatus)) {
      swal.fire({
        title: "Invalid status selected.",
        icon: "error",
        toast: true,
        position: "top-right",
        timer: 4000,
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }

    if (!specialCharRegex.test(updatedText)) {
      swal.fire({
        title: "Invalid message content.",
        text: "Only letters, numbers, and basic punctuation are allowed.",
        icon: "error",
        toast: true,
        position: "top-right",
        timer: 5000,
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }

    const tokens = JSON.parse(tokenString);
    try {
      const response = await axios.patch(
        `${baseURL}/api/messages/${currentMessage.message_id}/`,
        { content: updatedText, status: updatedStatus, journalist: journo.journalist_id },
        { headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.access}`,
        }, }
      );

      if (response.status === 200) {
        swal.fire({
          title: "Post edited successfully!",
          icon: "success",
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } else {
        swal.fire({
          title: 'There was an error editing the post. Please try again.'
        })
      }

      setMessages(messages.map(msg =>
        msg.message_id === currentMessage.message_id ? { ...msg, content: updatedText, status: updatedStatus } : msg
      ));

      setEditModalVisible(false);
    } catch (error) {
      console.error("Error updating post:", error);
    }
  };

  const fetchLocationName = async (lat, lon, messageId) => {
    const tokens = JSON.parse(tokenString);
    try {
      const response = await axios.get(
        `${baseURL}/api/get-location/?lat=${lat}&lon=${lon}`,
        {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
          },
        }
      );
      
      if (response.status == 200 && response.data) {
        setHoveredLocation(response.data);
        console.log("response:", response)
      } else {
        setHoveredLocation((prevState) => ({
          ...prevState,
          [messageId]: "Location not found.",
        }));
      }
    } catch (error) {
      console.error("Error fetching location name:", error);
      setHoveredLocation((prevState) => ({
        ...prevState,
        [messageId]: "Error fetching location.",
      }));
    }
  };
  
  const toggleMapVisibility = (messageId, lat, lon) => {
    setMapCoordinates({ lat, lon });
    setMapVisible((prevState) => ({
      ...prevState,
      [messageId]: !prevState[messageId],
    }));
  };

useEffect(() => {
  if (liveMessages.length === 0) return;

  const latest = liveMessages[liveMessages.length - 1];

  const newMsg = latest.data || latest.message;

  if (
    newMsg &&
    !messages.some(msg => msg.message_id === newMsg.message_id)
  ) {
    setMessages(prev => {
      const updated = [...prev, newMsg];
      return updated.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    });
  }
}, [liveMessages, messages]);

  const filteredMessages = messages
    .filter(message =>
      message.content?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="p-6">
      <NavMenu />
      <br/>
      <div className="max-h-[360px] overflow-y-auto">
        <Table>
          <TableHeader className="bg-zinc-300">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Text</TableHead>
              <TableHead>Location</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMessages.map((message) => (
              <React.Fragment key={message.message_id}>
                <TableRow
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => openEditModal(message)}
                >
                  <TableCell>{moment(message.created_date).format("YYYY-MM-DD HH:mm")}</TableCell>
                  <TableCell>{message.status}</TableCell>
                  <TableCell>{message.content}</TableCell>
                  <TableCell>
                    <a data-tooltip-id="loc" data-tooltip-content={hoveredLocation.suburb + ', ' + hoveredLocation.city || "Fetching location..."}>
                      <span
                        className="text-blue-500 cursor-pointer underline relative"
                        onMouseEnter={() => fetchLocationName(message.latitude, message.longitude, message.message_id)}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMapVisibility(message.message_id, message.latitude, message.longitude);
                        }}
                      >
                        {message.latitude}, {message.longitude}
                      </span>
                    </a>
                    <Tooltip id="loc" place="top" effect="solid" />
                  </TableCell>
                </TableRow>
                {mapVisible[message.message_id] && mapCoordinates && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white p-4 rounded-lg shadow-lg w-[80%] h-[80%] relative">
                      <button
                        className="absolute top-2 right-2 bg-red-600 text-white px-4 py-2 rounded"
                        onClick={() => toggleMapVisibility(message.message_id, null, null)}
                        aria-label="Close map"
                      >
                        Close
                      </button>
                      <iframe
                        width="100%"
                        height="100%"
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapCoordinates.lon - 0.01},${mapCoordinates.lat - 0.01},${mapCoordinates.lon + 0.01},${mapCoordinates.lat + 0.01}&layer=mapnik&marker=${mapCoordinates.lat},${mapCoordinates.lon}`}
                        allowFullScreen
                      ></iframe>
                    </div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Message Modal */}
      {editModalVisible && currentMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-[100]">
          <div className="bg-white p-6 rounded-lg w-2/3 shadow-lg">
            <h2 className="text-2xl font-bold mb-4">Edit News Article</h2>
            <form onSubmit={handleUpdateMessage}>
              <div className="mb-4">
                <label htmlFor="content" className="block mb-2 text-lg font-medium">
                  News Content
                </label>
                <textarea
                  id="content"
                  name="content"
                  value={updatedText}
                  onChange={(e) => setUpdatedText(e.target.value)}
                  className="w-full h-64 p-3 border border-gray-300 rounded resize-none"
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="status" className="block mb-2 text-lg font-medium">
                  Update Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={updatedStatus}
                  onChange={(e) => setUpdatedStatus(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded"
                  required
                >
                  <option value="Unverified">Unverified</option>
                  <option value="Pending">Pending</option>
                  <option value="Verified">Verified</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="bg-red-600 text-white px-6 py-2 rounded text-lg mr-4"
                  onClick={() => setEditModalVisible(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-6 py-2 rounded text-lg"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Journalist_Edit_Message;
