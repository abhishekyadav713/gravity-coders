// Minimal renderer for agent output: paragraphs and "- " bullet lines. No HTML is ever injected.
export default function RichText({ text }) {
  const blocks = [];
  let list = [];
  const flush = () => {
    if (list.length) {
      blocks.push(<ul key={`l${blocks.length}`}>{list.map((t, i) => <li key={i}>{t}</li>)}</ul>);
      list = [];
    }
  };
  String(text || '').split('\n').forEach((line) => {
    if (line.startsWith('- ')) list.push(line.slice(2));
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{line}</p>);
    }
  });
  flush();
  return <div className="rich">{blocks}</div>;
}
