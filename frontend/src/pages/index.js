import { useState, useEffect } from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemText,
  Typography,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Paper,
  Divider,
  IconButton,
  Modal,
  Chip
} from '@mui/material';
import {
  Add as AddIcon,
  AutoAwesome as AIIcon,
  Close as CloseIcon
} from '@mui/icons-material';

const API_BASE = 'http://localhost:3001';

export default function Home() {
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [composeForm, setComposeForm] = useState({
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    body: ''
  });

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/emails`);
      const data = await response.json();
      setEmails(data);
    } catch (error) {
      console.error('Error fetching emails:', error);
    }
  };

  const handleComposeSubmit = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/emails`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(composeForm),
      });
      
      if (response.ok) {
        const newEmail = await response.json();
        setEmails([newEmail, ...emails]);
        setComposeOpen(false);
        setComposeForm({ to: '', cc: '', bcc: '', subject: '', body: '' });
      }
    } catch (error) {
      console.error('Error creating email:', error);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    
    setIsGenerating(true);
    try {
      const routeResponse = await fetch(`${API_BASE}/api/ai/route`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      
      const { category } = await routeResponse.json();
      
      const generateResponse = await fetch(`${API_BASE}/api/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: aiPrompt, category }),
      });
      
      const { subject, body } = await generateResponse.json();
      
      setComposeForm(prev => ({
        ...prev,
        subject,
        body
      }));
      
      setAiModalOpen(false);
      setAiPrompt('');
    } catch (error) {
      console.error('Error generating AI content:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      <Box sx={{ 
        width: 300, 
        borderRight: 1, 
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" component="div">
            Emails
          </Typography>
        </Box>
        <List sx={{ flexGrow: 1, overflow: 'auto' }}>
          {emails.map((email) => (
            <ListItem
              key={email.id}
              button
              selected={selectedEmail?.id === email.id}
              onClick={() => setSelectedEmail(email)}
            >
              <ListItemText
                primary={email.subject || 'No Subject'}
                secondary={
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      To: {email.to}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(email.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                }
              />
            </ListItem>
          ))}
        </List>
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedEmail ? (
          <Paper sx={{ m: 2, p: 3, flexGrow: 1 }}>
            <Typography variant="h5" gutterBottom>
              {selectedEmail.subject || 'No Subject'}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                <strong>To:</strong> {selectedEmail.to}
              </Typography>
              {selectedEmail.cc && (
                <Typography variant="body2" color="text.secondary">
                  <strong>CC:</strong> {selectedEmail.cc}
                </Typography>
              )}
              {selectedEmail.bcc && (
                <Typography variant="body2" color="text.secondary">
                  <strong>BCC:</strong> {selectedEmail.bcc}
                </Typography>
              )}
            </Box>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {selectedEmail.body}
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ 
            flexGrow: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}>
            <Typography variant="h6" color="text.secondary">
              Select an email from the sidebar to view
            </Typography>
          </Box>
        )}
      </Box>

      <Fab
        color="primary"
        aria-label="compose"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setComposeOpen(true)}
      >
        <AddIcon />
      </Fab>

      <Dialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Compose Email
            <IconButton onClick={() => setComposeOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
            <Button
              variant="outlined"
              startIcon={<AIIcon />}
              onClick={() => setAiModalOpen(true)}
              size="small"
            >
              AI ✨
            </Button>
            <Chip label="AI Assistant" size="small" color="primary" />
          </Box>
          <TextField
            fullWidth
            label="To"
            value={composeForm.to}
            onChange={(e) => setComposeForm(prev => ({ ...prev, to: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="CC"
            value={composeForm.cc}
            onChange={(e) => setComposeForm(prev => ({ ...prev, cc: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="BCC"
            value={composeForm.bcc}
            onChange={(e) => setComposeForm(prev => ({ ...prev, bcc: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Subject"
            value={composeForm.subject}
            onChange={(e) => setComposeForm(prev => ({ ...prev, subject: e.target.value }))}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Body"
            value={composeForm.body}
            onChange={(e) => setComposeForm(prev => ({ ...prev, body: e.target.value }))}
            margin="normal"
            multiline
            rows={6}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setComposeOpen(false)}>Cancel</Button>
          <Button onClick={handleComposeSubmit} variant="contained">
            Send
          </Button>
        </DialogActions>
      </Dialog>

      {/* AI Modal */}
      <Modal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        aria-labelledby="ai-modal-title"
      >
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 400,
          bgcolor: 'background.paper',
          border: '2px solid #000',
          boxShadow: 24,
          p: 4,
        }}>
          <Typography id="ai-modal-title" variant="h6" component="h2" gutterBottom>
            AI Email Assistant
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Describe what your email should be about (e.g., "Meeting request for Tuesday")
          </Typography>
          <TextField
            fullWidth
            label="Email Description"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            multiline
            rows={3}
            sx={{ mb: 2 }}
          />
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={() => setAiModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAIGenerate} 
              variant="contained"
              disabled={isGenerating || !aiPrompt.trim()}
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </Box>
        </Box>
      </Modal>
    </Box>
  );
}
