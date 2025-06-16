import { useEffect, useRef, useState } from 'react';

export const useWebSocket = (url) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const ws = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectInterval = 5000; // 5 seconds

  const connect = () => {
    // Clear any existing connection
    if (ws.current) {
      ws.current.close();
    }

    const tokenString = localStorage.getItem('authTokens');
    const token = tokenString ? JSON.parse(tokenString).access : null;
    
    if (!token) {
      console.error('No auth token available');
      return;
    }

    try {
      let wsUrl;
      try {
        wsUrl = new URL(url);
        wsUrl.searchParams.set('token', token);
      } catch (e) {
        console.error('Invalid WebSocket URL:', url);
        return;
      }

      console.log('Connecting to WebSocket at:', wsUrl.toString());
      ws.current = new WebSocket(wsUrl.toString());

      ws.current.onopen = () => {
        console.log('WebSocket connected successfully');
        setIsConnected(true);
        reconnectAttempts.current = 0; // Reset reconnect attempts on successful connection
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('Message from server:', data);

          // Handle different message types
          switch (data.type) {
            case 'new_message':
              setMessages(prev => [...prev, data.data]);
              break;
            case 'new_article':
              setMessages(prev => [...prev, {
                type: 'new_article',
                data: data.article,
                message: data.message
              }]);
              break;
            case 'personal_notification':
              console.log('Message from server:', data.data);
              if (data.data?.article_id) {
                setMessages(prev => [...prev, data.data]);
              }
              break;
            default:
              console.log('Unknown message type:', data.type);
              setMessages(prev => [...prev, data]);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error, event.data);
        }
      };

      ws.current.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        
        // Attempt reconnection if this wasn't an intentional closure
        if (event.code !== 1000 && reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current += 1;
          console.log(`Attempting to reconnect (${reconnectAttempts.current}/${maxReconnectAttempts})...`);
          setTimeout(connect, reconnectInterval);
        }
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Error setting up WebSocket:', error);
    }
  };

  useEffect(() => {
    if (!url) return;
    connect();

    // Cleanup on unmount
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [url]);

  const sendMessage = (message) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      try {
        const messageToSend = typeof message === 'string' ? message : JSON.stringify(message);
        ws.current.send(messageToSend);
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
      }
    } else {
      console.warn('Cannot send message - WebSocket not connected');
    }
  };

  return { 
    isConnected, 
    messages, 
    sendMessage,
    reconnect: connect // Optional: expose reconnect function
  };
};