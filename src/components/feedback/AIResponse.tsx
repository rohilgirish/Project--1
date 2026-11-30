import React from 'react';

/** A deliberately limited, text-only renderer. No HTML, executable links or raw markup. */
function inline(line:string) {
  return line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part,i)=>
    part.startsWith('**')&&part.endsWith('**')&&part.length>4
      ? <strong key={i}>{part.slice(2,-2)}</strong>
      : part.startsWith('`')&&part.endsWith('`')&&part.length>2
      ? <code key={i}>{part.slice(1,-1)}</code>
      : <React.Fragment key={i}>{part}</React.Fragment>);
}
export function AIResponse({text}:{text:string}) {
  const lines=text.replace(/\\([*#])/g,'$1').split(/\r?\n/);
  const blocks:React.ReactNode[]=[];
  let list:string[]=[]; let ordered=false;
  function flush(){if(!list.length)return;const items=list.map((item,i)=><li key={i}>{inline(item)}</li>);blocks.push(ordered?<ol key={blocks.length}>{items}</ol>:<ul key={blocks.length}>{items}</ul>);list=[];}
  for(const raw of lines){const line=raw.trim();const bullet=line.match(/^([-*+]\s+|\d+\.\s+)(.+)$/);if(bullet){const o=/^\d/.test(bullet[1]);if(list.length&&o!==ordered)flush();ordered=o;list.push(bullet[2]);continue;}flush();if(!line)continue;
    if(/^#{1,6}\s+/.test(line))blocks.push(<h4 key={blocks.length}>{inline(line.replace(/^#{1,6}\s+/,''))}</h4>);
    else if(/^\*\*[^*]+\*\*$/.test(line))blocks.push(<h4 key={blocks.length}>{line.slice(2,-2)}</h4>);
    else blocks.push(<p key={blocks.length}>{inline(line)}</p>);
  }flush();return <div className="ai-response">{blocks}</div>;
}
