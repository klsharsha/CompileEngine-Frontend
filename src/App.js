import './App.css';
import { useEffect, useMemo, useRef, useState } from 'react';

const TERMINAL_STATUSES = [
  'SUCCESS',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
  'RUNTIME_ERROR'
];

function App() {
  const apiBase = process.env.REACT_APP_API_BASE || '/api';

  const templates = useMemo(() => ({
    JAVA:
      'public class Main {\n' +
      '    public static void main(String[] args) {\n' +
      '        System.out.println("Hello World");\n' +
      '    }\n' +
      '}\n',
    PYTHON: 'print("Hello World")\n',
    C:
      '#include <stdio.h>\n\n' +
      'int main() {\n' +
      '    printf("Hello World\\n");\n' +
      '    return 0;\n' +
      '}\n',
    CPP:
      '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    cout << "Hello World" << endl;\n}\n',
    JAVASCRIPT: 'console.log("Hello World");\n',
  }), []);

  const [language, setLanguage] = useState('JAVA');
  const [code, setCode] = useState(templates.JAVA);
  const [input, setInput] = useState('');

  const [submissionId, setSubmissionId] = useState(null);
  const [status, setStatus] = useState('IDLE');
  const [programOutput, setProgramOutput] = useState('');
  const [transportError, setTransportError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pollRef = useRef(null);

  /* Load template on language change */
  useEffect(() => {
    setCode(templates[language]);
  }, [language, templates]);

  /* Poll submission status (defensive & response-driven) */
  useEffect(() => {
    if (!submissionId) return;

    const poll = async () => {
      try {
        const res = await fetch(`${apiBase}/submissions/${submissionId}`);
        if (!res.ok) throw new Error('Status check failed');

        const data = await res.json();

        setStatus(data.status || 'UNKNOWN');
        setTransportError('');

        if (typeof data.output === 'string') {
          setProgramOutput(data.output);
        }

        const isTerminal =
          TERMINAL_STATUSES.includes(data.status) ||
          (data.output && data.output.length > 0);

        if (isTerminal) {
          clearInterval(pollRef.current);
        }
      } catch (err) {
        setTransportError(err.message);
        clearInterval(pollRef.current);
      }
    };

    poll();
    pollRef.current = setInterval(poll, 1500);
    return () => clearInterval(pollRef.current);
  }, [apiBase, submissionId]);

  /* Submit */
  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setProgramOutput('');
    setTransportError('');
    setStatus('PENDING');
    setSubmissionId(null);

    try {
      const res = await fetch(`${apiBase}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, code, input }),
      });

      if (!res.ok) throw new Error('Submission failed');

      const data = await res.json();
      setSubmissionId(data.submissionId);
    } catch (err) {
      setTransportError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  /* Decide output text */
  const isRunning = status === 'PENDING' || status === 'RUNNING';

  let outputText = 'No output yet.';
  if (programOutput) outputText = programOutput;
  else if (transportError) outputText = `Error: ${transportError}`;
  else if (isRunning) outputText = 'Running...';

  /* Decide output color based on RESPONSE */
  const getOutputClass = () => {
    if (!programOutput) {
      if (isRunning) return 'running';
      return 'idle';
    }

    const lower = programOutput.toLowerCase();
    if (
      lower.includes('error') ||
      lower.includes('exception') ||
      lower.includes('segmentation') ||
      lower.includes('killed')
    ) {
      return 'runtime_error';
    }
    return 'success';
  };

  return (
    <div className="page">
      <header className="header">
        <h1>CompileEngine</h1>
        <div className="status-bar">
          <span>Status</span>
          <span className="status-pill">{status}</span>
        </div>
      </header>

      <main className="workspace">
        <section className="card">
          <form onSubmit={handleSubmit}>
            <select value={language} onChange={e => setLanguage(e.target.value)}>
              {Object.keys(templates).map(lang => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>

            <textarea
              value={code}
              onChange={e => setCode(e.target.value)}
              spellCheck="false"
            />

            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Input"
            />

            <button disabled={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Run'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Output</h2>
          <pre className={`output ${getOutputClass()}`}>
            {outputText}
          </pre>
        </section>
      </main>
    </div>
  );
}

export default App;
