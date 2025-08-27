import { db } from '../db/index.js';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || ''
});

export default async function routes(fastify, options) {
  fastify.get('/ping', async (request, reply) => {
    return 'pong\n';
  });

  // Get all emails
  fastify.get('/api/emails', async (request, reply) => {
    try {
      const emails = await db('emails').select('*').orderBy('created_at', 'desc');
      return emails;
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  });

  // Get single email
  fastify.get('/api/emails/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      const email = await db('emails').where('id', id).first();
      if (!email) {
        reply.code(404).send({ error: 'Email not found' });
        return;
      }
      return email;
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  });

  // Create email
  fastify.post('/api/emails', async (request, reply) => {
    try {
      const { to, cc, bcc, subject, body } = request.body;
      const [email] = await db('emails').insert({
        to,
        cc,
        bcc,
        subject,
        body
      }).returning('*');
      return email;
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  });

  // AI Router Assistant
  fastify.post('/api/ai/route', async (request, reply) => {
    try {
      const { prompt } = request.body;
      
      const routerResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a router assistant that analyzes email prompts and determines which specialized assistant should handle them. 
            
            Classify the prompt into one of these categories:
            1. "sales" - for sales emails, cold outreach, business proposals, product introductions
            2. "followup" - for follow-up emails, checking in, reminders, polite inquiries
            
            Respond with ONLY the category name: "sales" or "followup"`
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.1
      });

      const category = routerResponse.choices[0].message.content.trim().toLowerCase();
      return { category };
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  });

  // AI Email Generation
  fastify.post('/api/ai/generate', async (request, reply) => {
    try {
      const { prompt, category } = request.body;
      
      let systemPrompt = "";
      if (category === "sales") {
        systemPrompt = `You are a Sales Assistant that generates concise, compelling sales emails. 
        
        Requirements:
        - Keep the email under 40 words total
        - Maximum 7-10 words per sentence
        - Focus on value proposition and clear call-to-action
        - Professional but engaging tone
        
        Generate both a subject line and email body. Format your response as JSON:
        {
          "subject": "Your subject line here",
          "body": "Your email body here"
        }`;
      } else if (category === "followup") {
        systemPrompt = `You are a Follow-up Assistant that generates polite, professional follow-up emails.
        
        Requirements:
        - Keep the email under 40 words total
        - Maximum 7-10 words per sentence
        - Polite and non-pushy tone
        - Clear but gentle reminder
        
        Generate both a subject line and email body. Format your response as JSON:
        {
          "subject": "Your subject line here",
          "body": "Your email body here"
        }`;
      }

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7
      });

      const content = response.choices[0].message.content;
      const parsed = JSON.parse(content);
      
      return parsed;
    } catch (error) {
      reply.code(500).send({ error: error.message });
    }
  });
}
