import { useState, useRef, useEffect } from 'react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  Search,
  Send,
  Copy,
  Check,
  Menu,
  X,
  FileText,
  ChevronRight,
  ChevronDown,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  Database,
  MessageSquare,
} from 'lucide-react'

// Agent configuration from PRD
const AGENT_ID = '6971ff15d6d0dcaec111a95f'
const RAG_ID = '6971ff03b562a35a07038809'

// TypeScript interfaces based on REAL test response
interface KnowledgeSearchResult {
  answer: string
  sources: any[]
  confidence: number
  related_topics: any[]
  additional_context: string
}

interface KnowledgeSearchMetadata {
  agent_name: string
  timestamp: string
  documents_searched: number
}

interface ChatMessage {
  id: string
  query: string
  response: NormalizedAgentResponse | null
  timestamp: string
  isLoading?: boolean
}

// Sub-components defined outside to prevent re-creation
function LeftSidebar({ isOpen, onToggle, onNewChat, onClearHistory, messageCount }: {
  isOpen: boolean
  onToggle: () => void
  onNewChat: () => void
  onClearHistory: () => void
  messageCount: number
}) {
  const [showUpload, setShowUpload] = useState(false)

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-200',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-900" />
              <h2 className="font-semibold text-gray-900">Knowledge Search</h2>
            </div>
            <button
              onClick={onToggle}
              className="lg:hidden p-1 hover:bg-gray-100 rounded"
            >
              <X className="h-5 w-5 text-gray-600" />
            </button>
          </div>

          <Button onClick={onNewChat} className="w-full" size="sm">
            <MessageSquare className="h-4 w-4 mr-2" />
            New Chat
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-2">
            <button
              onClick={() => setShowUpload(!showUpload)}
              className="w-full flex items-center justify-between p-2 hover:bg-gray-100 rounded text-sm font-medium text-gray-700"
            >
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Knowledge Base
              </div>
              {showUpload ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>

            {showUpload && (
              <div className="pl-2 pt-2">
                <KnowledgeBaseUpload
                  ragId={RAG_ID}
                  onUploadSuccess={(doc) => {
                    console.log('Document uploaded:', doc)
                  }}
                />
              </div>
            )}

            <Separator className="my-2" />

            <div className="text-xs text-gray-500 space-y-1">
              <p>Chat History: {messageCount} queries</p>
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-200 space-y-2">
          <Button
            onClick={onClearHistory}
            variant="outline"
            size="sm"
            className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear History
          </Button>
        </div>
      </div>
    </>
  )
}

function RightPanel({ isOpen, onToggle, currentResponse }: {
  isOpen: boolean
  onToggle: () => void
  currentResponse: NormalizedAgentResponse | null
}) {
  const result = currentResponse?.result as KnowledgeSearchResult | undefined
  const metadata = currentResponse?.metadata as KnowledgeSearchMetadata | undefined

  return (
    <div
      className={cn(
        'hidden lg:block border-l border-gray-200 bg-gray-50 transition-all duration-200',
        isOpen ? 'w-80' : 'w-0 overflow-hidden'
      )}
    >
      {isOpen && currentResponse && (
        <div className="h-full flex flex-col">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Source Details</h3>
            <button onClick={onToggle} className="p-1 hover:bg-gray-200 rounded">
              <X className="h-4 w-4 text-gray-600" />
            </button>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {/* Confidence Score */}
              {typeof result?.confidence === 'number' && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Confidence</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className={cn(
                          'h-2 rounded-full transition-all',
                          result.confidence > 0.7 ? 'bg-green-500' :
                          result.confidence > 0.4 ? 'bg-yellow-500' : 'bg-red-500'
                        )}
                        style={{ width: `${result.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-600">
                      {(result.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}

              {/* Documents Searched */}
              {metadata?.documents_searched !== undefined && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Documents Searched</p>
                  <p className="text-2xl font-bold text-blue-900">{metadata.documents_searched}</p>
                </div>
              )}

              {/* Sources */}
              {result?.sources && result.sources.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Sources</p>
                  <div className="space-y-2">
                    {result.sources.map((source, i) => (
                      <Card key={i} className="p-3">
                        <div className="flex items-start gap-2">
                          <Badge variant="outline" className="shrink-0">
                            [{i + 1}]
                          </Badge>
                          <div className="text-xs text-gray-600">
                            {typeof source === 'string' ? source : JSON.stringify(source)}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Topics */}
              {result?.related_topics && result.related_topics.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Related Topics</p>
                  <div className="flex flex-wrap gap-2">
                    {result.related_topics.map((topic, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {typeof topic === 'string' ? topic : JSON.stringify(topic)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Context */}
              {result?.additional_context && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Additional Context</p>
                  <p className="text-sm text-gray-600">{result.additional_context}</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}

function ChatBubble({ message, onCopy, onViewSources }: {
  message: ChatMessage
  onCopy: (text: string) => void
  onViewSources: () => void
}) {
  const [copied, setCopied] = useState(false)
  const result = message.response?.result as KnowledgeSearchResult | undefined
  const metadata = message.response?.metadata as KnowledgeSearchMetadata | undefined

  const handleCopy = () => {
    if (result?.answer) {
      onCopy(result.answer)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-4">
      {/* Query */}
      <div className="flex justify-end">
        <div className="bg-blue-900 text-white rounded-lg px-4 py-3 max-w-[80%]">
          <p className="text-lg">{message.query}</p>
          <p className="text-xs text-blue-200 mt-1">
            {new Date(message.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Response */}
      {message.isLoading ? (
        <div className="flex items-center gap-2 text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Searching knowledge base...</span>
        </div>
      ) : message.response ? (
        <div className="flex justify-start">
          <Card className="max-w-[80%] bg-white shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-900" />
                  <CardTitle className="text-sm font-medium text-gray-700">
                    {metadata?.agent_name || 'Knowledge Search Agent'}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={handleCopy}
                    className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                    title="Copy answer"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4 text-gray-600" />
                    )}
                  </button>
                  {result?.sources && result.sources.length > 0 && (
                    <button
                      onClick={onViewSources}
                      className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      title="View sources"
                    >
                      <ChevronRight className="h-4 w-4 text-gray-600" />
                    </button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {message.response.status === 'error' ? (
                <div className="text-red-600 text-sm">
                  {message.response.message || 'An error occurred'}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-gray-900 leading-relaxed">
                    {result?.answer || 'No answer available'}
                  </p>

                  {/* Inline Citations */}
                  {result?.sources && result.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {result.sources.map((_, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs cursor-pointer hover:bg-blue-50"
                          onClick={onViewSources}
                        >
                          [{i + 1}]
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Metadata */}
                  <div className="flex items-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                    {typeof result?.confidence === 'number' && (
                      <span>Confidence: {(result.confidence * 100).toFixed(0)}%</span>
                    )}
                    {metadata?.documents_searched !== undefined && (
                      <span>{metadata.documents_searched} docs searched</span>
                    )}
                    {metadata?.timestamp && (
                      <span>{new Date(metadata.timestamp).toLocaleTimeString()}</span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(false)
  const [selectedResponse, setSelectedResponse] = useState<NormalizedAgentResponse | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSearch = async () => {
    if (!input.trim() || isLoading) return

    const userQuery = input.trim()
    const messageId = `msg-${Date.now()}`

    // Add user message with loading state
    const newMessage: ChatMessage = {
      id: messageId,
      query: userQuery,
      response: null,
      timestamp: new Date().toISOString(),
      isLoading: true,
    }

    setMessages(prev => [...prev, newMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Call the Knowledge Search Agent
      const result = await callAIAgent(userQuery, AGENT_ID)

      // Update message with response
      setMessages(prev =>
        prev.map(msg =>
          msg.id === messageId
            ? { ...msg, response: result.response, isLoading: false }
            : msg
        )
      )

      // Auto-open right panel if sources are available
      const searchResult = result.response?.result as KnowledgeSearchResult | undefined
      if (searchResult?.sources && searchResult.sources.length > 0) {
        setSelectedResponse(result.response)
        setRightPanelOpen(true)
      }
    } catch (error) {
      console.error('Search error:', error)
      // Update with error state
      setMessages(prev =>
        prev.map(msg =>
          msg.id === messageId
            ? {
                ...msg,
                response: {
                  status: 'error',
                  result: {},
                  message: 'Failed to search knowledge base',
                },
                isLoading: false,
              }
            : msg
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setSelectedResponse(null)
    setRightPanelOpen(false)
  }

  const handleClearHistory = () => {
    if (messages.length > 0 && confirm('Clear all chat history?')) {
      handleNewChat()
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const handleViewSources = (response: NormalizedAgentResponse) => {
    setSelectedResponse(response)
    setRightPanelOpen(true)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSearch()
    }
  }

  return (
    <div className="h-screen flex bg-gray-50">
      {/* Left Sidebar */}
      <LeftSidebar
        isOpen={leftSidebarOpen}
        onToggle={() => setLeftSidebarOpen(!leftSidebarOpen)}
        onNewChat={handleNewChat}
        onClearHistory={handleClearHistory}
        messageCount={messages.length}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded"
            >
              <Menu className="h-5 w-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Knowledge Search Assistant</h1>
              <p className="text-sm text-gray-500">Ask anything about your documents</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <Button
                onClick={handleNewChat}
                variant="outline"
                size="sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                New Chat
              </Button>
            )}
          </div>
        </div>

        {/* Chat Messages */}
        <ScrollArea ref={scrollRef} className="flex-1 p-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md">
                <Database className="h-16 w-16 text-blue-900 mx-auto mb-4" />
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  Welcome to Knowledge Search
                </h2>
                <p className="text-gray-600 mb-6">
                  Upload documents to your knowledge base and ask questions to get comprehensive answers
                  with source citations.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <p className="font-medium text-blue-900 mb-2">Getting Started:</p>
                  <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                    <li>Click the sidebar to upload PDF, DOCX, or TXT files</li>
                    <li>Wait for documents to be indexed</li>
                    <li>Ask questions in the search bar below</li>
                    <li>Get answers with source citations and confidence scores</li>
                  </ol>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map(message => (
                <ChatBubble
                  key={message.id}
                  message={message}
                  onCopy={handleCopy}
                  onViewSources={() => message.response && handleViewSources(message.response)}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Input Bar */}
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask anything about your documents..."
                  disabled={isLoading}
                  className="pl-10 h-12 text-lg"
                />
              </div>
              <Button
                onClick={handleSearch}
                disabled={isLoading || !input.trim()}
                size="lg"
                className="px-6"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <RightPanel
        isOpen={rightPanelOpen}
        onToggle={() => setRightPanelOpen(!rightPanelOpen)}
        currentResponse={selectedResponse}
      />
    </div>
  )
}
