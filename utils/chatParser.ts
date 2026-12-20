
import { Conversation, Message } from '../types';

/**
 * Parses the chat.html file content provided by ChatGPT data export.
 * Note: ChatGPT's chat.html structure often has a list of conversations
 * each with titles and messages inside div containers.
 */
export const parseChatHtml = (htmlContent: string): Conversation[] => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  
  // The structure of ChatGPT's chat.html usually contains divs for conversations
  const conversationDivs = Array.from(doc.querySelectorAll('div.conversation'));
  
  if (conversationDivs.length === 0) {
    // Fallback if the class names changed - look for standard containers
    // This is a common pattern in the HTML exports
    const allDivs = Array.from(doc.querySelectorAll('div'));
    // We try to find patterns that look like conversation headers
    // Actually, a safer way for ChatGPT exports is often finding the JSON script tag
    // but the user specifically asked for HTML upload analysis.
  }

  const conversations: Conversation[] = conversationDivs.map((div, index) => {
    const title = div.querySelector('h4')?.textContent || `Conversation ${index + 1}`;
    const messageDivs = Array.from(div.querySelectorAll('.message'));
    
    const messages: Message[] = messageDivs.map(msgDiv => {
      const author = msgDiv.querySelector('.author')?.textContent?.toLowerCase() || '';
      const content = msgDiv.querySelector('.content')?.textContent || '';
      // Fix: cast role to satisfy the Message interface union type 'user' | 'assistant'
      return {
        role: (author.includes('user') ? 'user' : 'assistant') as 'user' | 'assistant',
        content: content.trim()
      };
    }).filter(m => m.content.length > 0);

    return {
      id: `conv-${index}`,
      title,
      createTime: '', // HTML export might not have granular timestamps in simple view
      messages
    };
  });

  // If we couldn't find specific classes, try a more aggressive text extraction
  if (conversations.length === 0) {
     const titleElements = doc.querySelectorAll('h3');
     const results: Conversation[] = [];
     titleElements.forEach((h3, i) => {
        const title = h3.textContent || `Chat ${i}`;
        const messages: Message[] = [];
        let sibling = h3.nextElementSibling;
        while(sibling && sibling.tagName !== 'H3') {
            if (sibling.classList.contains('message')) {
                const author = sibling.querySelector('div')?.textContent?.toLowerCase() || '';
                const text = sibling.lastElementChild?.textContent || '';
                // Fix: cast role to satisfy the Message interface union type 'user' | 'assistant'
                messages.push({
                    role: (author.includes('user') ? 'user' : 'assistant') as 'user' | 'assistant',
                    content: text
                });
            }
            sibling = sibling.nextElementSibling;
        }
        if (messages.length > 0) {
            results.push({ id: `c-${i}`, title, createTime: '', messages });
        }
     });
     return results;
  }

  return conversations;
};

export const getSummarizedHistory = (conversations: Conversation[], limit: number = 20): string => {
    // Create a compact string version for the LLM to understand context without hitting token limits
    return conversations.slice(0, limit).map(c => {
        const snippet = c.messages.slice(0, 2).map(m => `${m.role.toUpperCase()}: ${m.content.substring(0, 100)}...`).join('\n');
        return `### ${c.title}\n${snippet}`;
    }).join('\n\n');
};
