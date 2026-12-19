import ritDtLogo from '../assets/rit-dt-logo.png';
import './RitFooter.css';

export default function RitFooter() {
  return (
    <footer className="rit-footer">
      <span>Brought to you by</span>
      <div className="rit-wordmark">
        <img src={ritDtLogo} alt="RIT Digital Transformations" width="1024" height="768" />
      </div>
    </footer>
  );
}
