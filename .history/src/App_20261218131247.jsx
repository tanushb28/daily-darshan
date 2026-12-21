import { useState } from 'react';
// 1. The Data Array
// to add: minutecryptic, magnitudle (daily question), maptap.gg 
//things encased in {...} are JavaScript objects. 
const GAMES = [
  { id: 'wordle', name: 'Wordle', url: 'https://www.nytimes.com/games/wordle/index.html' },
  { id: 'connections', name: 'Connections', url: 'https://www.nytimes.com/games/connections' },
  { id: 'krillion', name: 'Krillion', url: 'https://www.krillion.io/' }, // Update with the real URL
  { id: 'chainle', name: 'Chainle', url: 'https://chainle.io/' },
  { id: 'poople', name: 'Poople', url: 'https://poople.io/' } // Update with the real URL
];

// 2. The GameTile Component Blueprint
// The { name, url } inside the parentheses is "destructuring" the props passed to it
/* ############################################33
React Component is just a standard function. 
But instead of returning an integer or a string like a normal function, it returns a chunk of HTML! 
 */ 

function GameTile({ name, url }) {
  //This is JSX, HTML inside the return of JS. 
  return (
    <div style={{ border: '2px solid #333', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
      <h2>{name}</h2>
      <a href={url} target="_blank" rel="noreferrer">Play Game</a>
    </div>
  );
}

// 3. The Main App Component
export default function App() { //equivalent to a main() function
  
  const [pastedText, setPastedText] = useState("");

  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h1>Daily Darshan</h1>
      
      {/* CSS Flexbox to put the tiles in a row/grid */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '40px' }}>
        
        {/* Looping over the array to generate components */}
        {GAMES.map((game) => (
          <GameTile key={game.id} name={game.name} url={game.url} />
        ))}

      </div>

      {/* The Score Entry Section (We will build the logic for this next!) */}
      <div>
        <h2>Submit Your Scores</h2>
        <textarea 
          rows="5" 
          cols="40" 
          placeholder="Paste your copied game result here..."
          // 3. Bind the textarea to React state
          value={pastedText} 
          onChange={(e) => setPastedText(e.target.value)}
        ></textarea>
        <br />
        <button 
          style={{ marginTop: '10px' }}
          // Just to prove it works:
          onClick={() => console.log("Current memory holds:", pastedText)}
        >
          Parse Score
        </button>
      </div>
    </div>
  );
}