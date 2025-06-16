import React, { useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import useDocumentTitle from '../../hooks/useDocumentTitle';
import axios from 'axios';
import { baseURL } from '../../lib/useApi';
import AuthContext from '../../context/AuthContext';

const AuditTrails = () => {
  useDocumentTitle('Audit Trails');
  const tokenString = localStorage.getItem('authTokens');
  const tokens = JSON.parse(tokenString);
  const [search, setSearch] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        const response = await axios.get(`${baseURL}/api/audit-logs/`, {
          headers: {
            Authorization: `Bearer ${tokens?.access}`,
          },
          params: {
            search: search || undefined,
            model_type: modelFilter !== 'all' ? modelFilter : undefined,
          },
        });
        setLogs(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch audit logs. You may not have permission.');
        setLoading(false);
        console.error('Error fetching audit logs:', err);
      }
    };

    const debounceTimer = setTimeout(() => {
      fetchAuditLogs();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [search, modelFilter, tokens]);

  return (
    <Card className="p-4 shadow-md">
      <CardHeader>
        <CardTitle className="text-xl">Audit Trails</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 mb-4">
          <Input
            type="text"
            placeholder="Search by user, action, or IP"
            className="flex-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={modelFilter} onValueChange={setModelFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by model" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Models</SelectItem>
              <SelectItem value="user">Users</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
              <SelectItem value="journalist">Journalists</SelectItem>
              <SelectItem value="neighbour">Neighbours</SelectItem>
              <SelectItem value="message">Messages</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {loading ? (
          <p>Loading audit logs...</p>
        ) : error ? (
          <p className="text-red-500">{error}</p>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Related Object</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{log.user}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                    <TableCell>{log.ip_address}</TableCell>
                    <TableCell>{log.details}</TableCell>
                    <TableCell>
                      {log.content_type && log.object_id ? (
                        `${log.content_type} #${log.object_id}`
                      ) : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {logs.length === 0 && !loading && (
              <p className="text-sm text-muted mt-4">No logs found matching your criteria.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default AuditTrails;