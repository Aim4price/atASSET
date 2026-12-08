'use client';

import {useContext, useEffect, useRef} from 'react';
import {PaperworkHeaderContext} from './asset-register/paperworkCardLayout';
import {createPortal} from './WebsitePortal';
import ui from './AssetPaperworkFields.module.css';

export default function PaperworkTaskHeader({title, hint}: {title:string; hint?:string}) {
  const host = useContext(PaperworkHeaderContext);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({preventScroll:true});
  }, [title, host]);
  const content = <div className={ui.taskHeader}>
    <h3 ref={heading} tabIndex={-1}>{title}</h3>
    {hint && <p>{hint}</p>}
  </div>;
  return host ? createPortal(content, host) : content;
}
