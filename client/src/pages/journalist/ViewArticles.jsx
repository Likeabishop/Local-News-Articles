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


const ViewArticles = () => {
  useDocumentTitle('View Articles');

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [articleViewModal, setArticleViewModal] = useState(false);
  const [msgId, setMsgId] = useState();
  const [loading, setLoading] = useState(true);
  const [postData, setPostData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [pastArticles, setPastArticles] = useState([]);
  const [pastArticlesModal, setPastArticlesModal] = useState(false);
  const [users, setUsers] = useState({});
  const [decodedUser, setDecodedUser] = useState(null);
  const [expandedMessageId, setExpandedMessageId] = useState(null);
  const [articleModalVisible, setArticleModalVisible] = useState(false);
  const [journalist, setJournalist] = useState();
  const [newArticle, setNewArticle] = useState({
    message_id: msgId,
    journalist_id: journalist,
    content: "",
    pictures: null,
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
          const [articleResponse, messageResponse, userResponse, journalistRes] = await Promise.all([
            axios.get(`${baseURL}/api/newsarticles/`, {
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
          setArticles(articleResponse.data);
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

  const toggleExpand = (messageId) => {
    setExpandedMessageId(expandedMessageId === messageId ? null : messageId);
    setMsgId(messageId)
    setNewArticle({ ...newArticle, journalist: journalist.journalist_id, message: messageId });
  };

  const handleOpenModal = () => {
    setArticleModalVisible(true);
  };

  const handleCloseModal = () => {
    setArticleModalVisible(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const tokens = JSON.parse(tokenString);

    try {
      const response = await axios.post(`${baseURL}/api/newsarticle/`, newArticle, 
        {
        headers: { Authorization: `Bearer ${tokens.access}` },
      });

      if (response.status === 201) {
                    swal.fire({
                      title: "Article submitted successfully!",
                      icon: "success",
                      toast: true,
                      timer: 6000,
                      position: 'top-right',
                      timerProgressBar: true,
                      showConfirmButton: false,
                    });
            
                  } else {
                    swal.fire({
                      title: 'There was an error submitting the article. Please try again.'
                    })
                  }
  
      handleCloseModal();
    } catch (error) {
      console.error("Error submitting article:", error);
    }
  };

  const handleViewArticle = (messageId) => {
    const latestArticle = articles
      .filter((r) => r.message === messageId)
      .reduce((latest, current) => 
        !latest || new Date(current.created_date) > new Date(latest.created_date) ? current : latest,
        null
      );

    if (latestArticle) {
      setSelectedArticle(latestArticle);
      setArticleViewModal(true);
    } else {
      swal.fire({
        title: "No article found for this post.",
        icon: "info",
        toast: true,
        timer: 4000,
        position: "top-right",
        timerProgressBar: true,
        showConfirmButton: false,
      });
    }
  };
  
  const handleViewPastArticles = (messageId) => {
    // Get all reports related to this message
    const relatedArticles = articles.filter((r) => r.message === messageId);
  
    if (relatedArticles.length === 0) {
      swal.fire({
        title: "No articles found for this post.",
        icon: "info",
        toast: true,
        timer: 4000,
        position: "top-right",
        timerProgressBar: true,
        showConfirmButton: false,
      });
      return;
    }
  
    // Find the latest report (most recent `created_date`)
    const latestArticle = relatedArticles.reduce((latest, current) =>
      new Date(current.created_date) > new Date(latest.created_date) ? current : latest
    );
  
  
    // Filter out reports that are older than the latest one
    const olderArticles = relatedArticles.filter(
      (r) => new Date(r.created_date) < new Date(latestArticle.created_date)
    );
  
    console.log("Past Articles (Older than Latest):", olderArticles);
  
    if (olderArticles.length > 0) {
      setPastArticles(olderArticles);
      setPastArticlesModal(true);
    } else {
      swal.fire({
        title: "No previous news articles found for this post.",
        icon: "info",
        toast: true,
        timer: 4000,
        position: "top-right",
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
          <TableHeader className="bg-zinc-300 dark:bg-gray-600 dark:text-white">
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
                  className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => toggleExpand(message.message_id)}
                >
                  <TableCell>{moment(message.created_date).format("YYYY-MM-DD HH:mm")}</TableCell>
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
                        <p><strong>Created At:</strong> {moment(message.created_date).format("YYYY-MM-DD HH:mm:ss")}</p>
                        <p><strong>Status:</strong> {message.status}</p>
                        <p><strong>Text:</strong> {message.content}</p>
                        <p><strong>Location:</strong>{hoveredLocation[message.message_id]
    ? `${hoveredLocation[message.message_id].suburb}, ${hoveredLocation[message.message_id].city}`
    : "Fetching location..."}</p>
                        {/* View Report Button */}
                          <button
                              onClick={() => handleViewArticle(message.message_id)}
                              className="mt-4 bg-green-600 text-white px-4 py-2 rounded"
                          >
                              View Latest Article
                          </button>
                          
  <button
    onClick={() => handleViewPastArticles(message.message_id)}
    className="mt-4 bg-blue-600 text-white px-4 py-2 rounded ml-4"
  >
    View Past Articles
  </button>


  {pastArticlesModal && (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white p-8 rounded-lg w-5/6 max-h-[90vh] overflow-y-auto shadow-lg">
        <h2 className="text-2xl font-bold mb-4">Past Articles</h2>
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-200">
              <th className="border p-2">Date</th>
              <th className="border p-2">Content</th>
              <th className="border p-2">Images</th>
            </tr>
          </thead>
          <tbody>
            {pastArticles.map((article) => (
              <tr key={article.article_id}>
                <td className="border p-2">{moment(article.created_date).format("YYYY-MM-DD HH:mm")}</td>
                <td className="border p-2">{article.content}</td>
                <td className="border p-2">
                  {article.pictures ? (
                    <img src={article.pictures.split(",")[0]} alt="Article" className="h-16 w-16 object-cover" />
                  ) : (
                    "No Image"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={() => setPastArticlesModal(false)} className="mt-4 bg-red-600 text-white px-6 py-2 rounded">
          Close
        </button>
      </div>
    </div>
  )}

                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      {articleViewModal && selectedArticle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg w-5/6 max-h-[90vh] overflow-y-auto shadow-lg">
            {/* Title */}
            <div className="flex justify-between items-center border-b pb-4 mb-4">
                <h2 className="text-3xl font-bold">Article Details</h2>
                <button
                onClick={() => setArticleViewModal(false)}
                className="text-red-600 text-xl font-semibold"
                >
                ✕
                </button>
            </div>

            {/* Report Content */}
            <div className="space-y-4">
                <p className="whitespace-pre-line"><strong>Article Content:</strong> {selectedArticle.content}</p>
                <p>
                    <strong>Image sources:</strong> 
                    <br/>
                    {selectedArticle.pictures}
                </p>
                <p><strong>Created At:</strong> {moment(selectedArticle.created_at).format("YYYY-MM-DD HH:mm:ss")}</p>
            </div>

            {/* Pictures Section */}
            {selectedArticle.pictures && (
                <div className="mt-6">
                <h3 className="text-xl font-semibold mb-2">Attached Pictures</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedArticle.pictures.split(",").map((pic, index) => (
                    <img 
                        key={index} 
                        src={pic.trim()} 
                        alt={`Article Image ${index + 1}`} 
                        className="w-full h-64 object-cover rounded-lg shadow-md"
                    />
                    ))}
                </div>
                </div>
            )}

            {/* Close Button */}
            <div className="flex justify-end mt-6">
                <button
                onClick={() => setArticleViewModal(false)}
                className="bg-red-600 text-white px-6 py-2 rounded-lg text-lg"
                >
                Close
                </button>
            </div>
            </div>
        </div>
        )}


    </div>
  );
};

export default ViewArticles;
