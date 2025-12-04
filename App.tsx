import React from 'react';
import SetupGuide from './components/SetupGuide';
import { MessageSquareIcon, GithubIcon } from './components/icons/Icons';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col antialiased">
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700 p-4 flex justify-between items-center shadow-lg sticky top-0 z-10">
        <div className="flex items-center space-x-3">
          <MessageSquareIcon className="h-8 w-8 text-green-400" />
          <h1 className="text-xl font-bold text-white tracking-wide">WhatsApp Auto-Reply (Live)</h1>
        </div>
         <a href="https://github.com/google/generative-ai-docs/tree/main/site/en/gemini-api/docs/integrations/google_ai_platform" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
            <GithubIcon className="h-6 w-6"/>
        </a>
      </header>

      <main className="flex-grow p-4 md:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto">
            <div className="bg-gray-800/60 p-6 rounded-lg border border-gray-700 mb-8 text-center">
                <h2 className="text-2xl font-bold text-white">Application is Live</h2>
                <p className="mt-2 text-gray-400">
                    This application is no longer a simulation. It is now a live backend service.
                    <br />
                    Follow the setup guide below to connect it to your WhatsApp Business Account. Once connected, it will automatically reply to incoming messages using AI.
                </p>
            </div>
            <SetupGuide />
        </div>
      </main>
    </div>
  );
};

export default App;