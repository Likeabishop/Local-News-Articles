import { Button } from "../../components/ui/button";
import React, { useState, useEffect } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../../components/ui/table";
import { useNavigate } from "react-router-dom";
import NavMenu from "../../components/NavMenu";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import moment from "moment";
import { FaFileAlt } from "react-icons/fa";
import swal from 'sweetalert2';
import {baseURL, WSURL} from "../../lib/useApi"
import { useWebSocket } from "../../hooks/useWebSockets";
import useDocumentTitle from '../../hooks/useDocumentTitle'; 
import { useOutletContext } from 'react-router-dom';

const PostManagement = () => {
  useDocumentTitle('Post Management');

  const navigate = useNavigate();
  const [msgId, setMsgId] = useState();
  const [loading, setLoading] = useState(true);
  const [postData, setPostData] = useState([]);
  const [neighbour, setNeighbour] = useState([]);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState({});
  const [decodedUser, setDecodedUser] = useState(null);
  const [expandedMessageId, setExpandedMessageId] = useState(null);
  const [articleModalVisible, setArticleModalVisible] = useState(false);
  const [journalist, setJournalist] = useState();
  const [newArticle, setNewArticle] = useState({
    message_id: msgId,
    journalist_id: journalist,
    content: "",
    title: "",
    pictures: [],
  });
  const [hoveredLocation, setHoveredLocation] = useState({});
const { messages: liveMessages, isConnected, sendMessage } = useWebSocket(`${WSURL}/posts/`);
  const tokenString = localStorage.getItem("authTokens");
  const { searchTerm } = useOutletContext();

  useEffect(() => {
    if (tokenString) {
      const tokens = JSON.parse(tokenString);
      if (tokens.access) {
        const decoded = jwtDecode(tokens.access);
        setDecodedUser(decoded);
      }
    }
    
  }, [tokenString]);

  useEffect(() => {
    const fetchData = async () => {
      if (tokenString && decodedUser) {
        const tokens = JSON.parse(tokenString);

        try {
          const [neighbourResponse, messageResponse, userResponse, journalistRes] = await Promise.all([
            axios.get(`${baseURL}/api/neighbours/`, {
              headers: { Authorization: `Bearer ${tokens.access}` },
            }),
            axios.get(`${baseURL}/api/messages/`, {
              headers: { Authorization: `Bearer ${tokens.access}` },
            }),
            axios.get(`${baseURL}/api/users/`, {
              headers: { Authorization: `Bearer ${tokens.access}` },
            }),
            axios.get(`${baseURL}/api/journalists/`, {
              headers: { Authorization: `Bearer ${tokens.access}` },
            }),
          ]);

          
          const userMap = userResponse.data.reduce((acc, user) => {
            acc[user.user_id] = user;
            return acc;
          }, {});
          setUsers(userMap);
          setNeighbour(neighbourResponse.data);
          setMessages(
  messageResponse.data.sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
);

          setJournalist(journalistRes.data.find(journalist => 
            journalist.user === decodedUser.user_id
          ));
          
        } catch (error) {
          console.error("Error fetching data:", error);
        }
        setLoading(false);
      }
    };

    fetchData();
  }, [tokenString, decodedUser]);

  // Update toggleExpand to reset the form:
const toggleExpand = (messageId) => {
  setExpandedMessageId(expandedMessageId === messageId ? null : messageId);
  setMsgId(messageId);
  setNewArticle({
    message_id: messageId,
    journalist_id: journalist,
    content: "",
    title: "",
    pictures: []
  });
};

  const handleOpenModal = (message) => {
    if(message.journalist == null){
      swal.fire({
        title: "News Article cannot be written when the post has not been reviewed!",
        icon: "error",
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }
    setArticleModalVisible(true);
  };

  const handleCloseModal = () => {
    setArticleModalVisible(false);
  };

  // Update the handleSubmit function:
const handleSubmit = async (e) => {
  e.preventDefault();
  const tokens = JSON.parse(tokenString);

  // Validate required fields
  if (!newArticle.title || !newArticle.content) {
    swal.fire({
      title: "Error",
      text: "Both title and content are required",
      icon: "error",
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
    return;
  }
console.log("newArticle:", newArticle)
  try {
    const formData = new FormData();
    formData.append('message', newArticle.message_id);
    formData.append('journalist', newArticle.journalist_id.journalist_id);
    formData.append('title', JSON.stringify(newArticle.title));
    formData.append('content', JSON.stringify(newArticle.content));
    
    // Append each picture file
    newArticle.pictures.forEach((file, index) => {
      formData.append(`uploaded_images`, file);
    });

    const response = await axios.post(`${baseURL}/api/newsarticles/`, formData, {
      headers: { 
        Authorization: `Bearer ${tokens.access}`,
        'Content-Type': 'multipart/form-data'
      },
    });

    if (response.status === 201) {
      swal.fire({
        title: "News Article submitted successfully!",
        icon: "success",
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
      handleCloseModal();
    }
  } catch (error) {
    console.error("Error submitting news article:", error);
    swal.fire({
      title: "Error",
      text: error.response?.data?.message || "Failed to submit article",
      icon: "error",
        toast: true,
        timer: 6000,
        position: 'top-right',
        timerProgressBar: true,
        showConfirmButton: false,
      });
  }
};

    useEffect(() => {
  const fetchAllLocations = async () => {
    const tokens = JSON.parse(tokenString);
    const locationMap = {};

    await Promise.all(
      messages.map(async (message) => {
        if (message.latitude && message.longitude) {
          try {
            const response = await axios.get(
              `${baseURL}/api/get-location/?lat=${message.latitude}&lon=${message.longitude}`,
              {
                headers: {
                  Authorization: `Bearer ${tokens.access}`,
                },
              }
            );

            if (response.status === 200 && response.data) {
              locationMap[message.message_id] = response.data;
            } else {
              locationMap[message.message_id] = {
                suburb: "Unknown",
                city: "Unknown",
              };
            }
          } catch (error) {
            console.error("Error fetching location for message ID", message.message_id, error);
            locationMap[message.message_id] = {
              suburb: "Error",
              city: "Fetching failed",
            };
          }
        }
      })
    );
console.log('locationMap:', locationMap)
    setHoveredLocation(locationMap);
  };

  if (messages.length > 0 && tokenString) {
    fetchAllLocations();
  }
}, [messages, tokenString]);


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

// Update the file input handler
const handleFileChange = (e) => {
  setNewArticle({
    ...newArticle,
    pictures: Array.from(e.target.files) // Convert FileList to array
  });
};

  const filteredMessages = messages
    .filter(message =>
      message.content?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="p-6">
      <NavMenu />
      {expandedMessageId && (
        <div className="flex justify-end mb-4 mt-4">
          <button
            onClick={() => handleOpenModal(messages.find(m => m.message_id === expandedMessageId))}
            className="flex items-center bg-blue-600 p-4 rounded-md text-white"
          >
            <FaFileAlt className="mr-2" /> Add New News Article
          </button>
        </div>
      )}

      <div className="max-h-[360px] overflow-y-auto">
        <Table>
          <TableHeader className="bg-zinc-300 dark:bg-gray-600 dark:text-white">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Content</TableHead>
              <TableHead>Location</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMessages.map((message) => (
              <React.Fragment key={message.message_id}>
                <TableRow
                  className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => toggleExpand(message.message_id)}
                >
                  <TableCell>
                    {moment(message.created_date).format("YYYY-MM-DD HH:mm")}
                  </TableCell>
                  <TableCell>{message.status}</TableCell>
                  <TableCell>{message.content}</TableCell>
                  <TableCell>
                    {hoveredLocation[message.message_id]
                      ? `${hoveredLocation[message.message_id].suburb}, ${hoveredLocation[message.message_id].city}`
                      : "Fetching location..."}
                  </TableCell>
                </TableRow>

                {expandedMessageId === message.message_id && (
                  <TableRow className="bg-gray-200 dark:bg-gray-800">
                    <TableCell colSpan="4">
                      <div className="p-4">
                        <p>
                          <strong>Created At:</strong>{" "}
                          {moment(message.created_date).format("YYYY-MM-DD HH:mm:ss")}
                        </p>
                        <p>
                          <strong>Status:</strong> {message.status}
                        </p>
                        <p>
                          <strong>Content:</strong> {message.content}
                        </p>
                        <p><strong>Location:</strong>{hoveredLocation[message.message_id]
    ? `${hoveredLocation[message.message_id].suburb}, ${hoveredLocation[message.message_id].city}`
    : "Fetching location..."}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>


      
{articleModalVisible && (
  <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
    <div className="bg-white p-6 rounded-lg w-2/3 shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Submit New News Article</h2>
      <form onSubmit={handleSubmit}>
        {/* Add Title Field */}
        <div className="mb-4">
          <label className="block mb-2 text-lg font-medium">Title</label>
          <input
            type="text"
            className="w-full p-3 border border-gray-300 rounded"
            value={newArticle.title}
            onChange={(e) => setNewArticle({
              ...newArticle,
              title: e.target.value
            })}
            required
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2 text-lg font-medium">Content</label>
          <textarea
            className="w-full h-32 p-3 border border-gray-300 rounded resize-none"
            value={newArticle.content}
            onChange={(e) => setNewArticle({
              ...newArticle,
              content: e.target.value
            })}
            required
          />
        </div>
        <div>
          <label>Pictures</label>
          <input 
            type="file" 
            multiple
            className="border p-2 w-full rounded-md cursor-pointer"
            onChange={handleFileChange}
          />
          {newArticle.pictures.length > 0 && (
    <div className="mt-2">
      <p>Selected files: {newArticle.pictures.length}</p>
      <ul className="list-disc pl-5">
        {newArticle.pictures.map((file, index) => (
          <li key={index}>{file.name}</li>
        ))}
      </ul>
    </div>
  )}
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            className="cursor-pointer bg-red-600 text-white px-6 py-2 rounded text-lg mr-4"
            onClick={() => setArticleModalVisible(false)}
          >
            Cancel
          </button>
          <Button type="submit" className="cursor-pointer bg-blue-600 text-white px-6 py-2 rounded text-lg">
            Submit
          </Button>
        </div>
      </form>
    </div>
  </div>
)}
    </div>
  );
};

export default PostManagement;
