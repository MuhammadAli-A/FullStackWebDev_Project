# Decentralized Voting System

A full-stack blockchain-based voting application that ensures transparent, secure, and tamper-proof elections using Ethereum smart contracts, Web3.js, and a Python FastAPI backend.

## 🚀 Features

- **Blockchain-Powered Voting**: Immutable voting records stored on Ethereum blockchain
- **Smart Contract Security**: Solidity smart contracts with admin controls and voting period management
- **User Authentication**: JWT-based authentication system with MongoDB
- **Admin Dashboard**: Comprehensive admin panel for managing candidates and voting periods
- **Real-time Results**: Live vote counting and results display
- **Transparent Audit Trail**: Event logging for all major operations
- **Secure Backend API**: RESTful API built with FastAPI
- **Responsive UI**: Modern HTML/CSS/JavaScript frontend

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v14.x or higher)
- [Python](https://www.python.org/) (v3.8 or higher)
- [Truffle Suite](https://trufflesuite.com/) (`npm install -g truffle`)
- [Ganache](https://trufflesuite.com/ganache/) (for local blockchain)
- [MongoDB](https://www.mongodb.com/) (v4.x or higher)
- [MetaMask](https://metamask.io/) browser extension

## 🛠️ Technology Stack

### Blockchain Layer
- **Solidity** ^0.5.15 - Smart contract development
- **Truffle Suite** - Development framework
- **Web3.js** - Ethereum JavaScript API
- **Ganache** - Local blockchain for development

### Backend
- **FastAPI** - Modern Python web framework
- **MongoDB** - NoSQL database
- **JWT** - JSON Web Tokens for authentication
- **bcrypt** - Password hashing

### Frontend
- **HTML5/CSS3** - Markup and styling
- **JavaScript** - Client-side logic
- **Web3.js** - Blockchain interaction

## 📁 Project Structure

```
FullStackWebDev_Project/
├── contracts/              # Solidity smart contracts
│   ├── Voting.sol         # Main voting contract
│   └── Migrations.sol     # Truffle migrations contract
├── migrations/            # Truffle deployment scripts
│   ├── 1_initial_migration.js
│   └── 2_deploy_contracts.js
├── build/                 # Compiled contract artifacts
│   └── contracts/
├── Database_API/          # Python FastAPI backend
│   ├── main.py           # API endpoints
│   ├── requirements.txt  # Python dependencies
│   └── start_api.bat     # Windows startup script
├── src/                   # Frontend source files
│   ├── html/
│   │   ├── index.html    # Voting interface
│   │   ├── login.html    # Authentication page
│   │   └── admin.html    # Admin dashboard
│   ├── css/              # Stylesheets
│   └── js/               # JavaScript modules
├── truffle-config.js     # Truffle configuration
├── package.json          # Node.js dependencies
└── index.js              # Express server entry point
```

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/MuhammadAli-A/FullStackWebDev_Project.git
cd FullStackWebDev_Project
```

### 2. Install Node.js Dependencies

```bash
npm install
```

### 3. Install Python Dependencies

```bash
cd Database_API
pip install -r requirements.txt
cd ..
```

### 4. Configure Environment Variables

Create a `.env` file in the `Database_API` directory:

```env
MONGODB_URI=mongodb://localhost:27017/voting_db
JWT_SECRET=your_jwt_secret_key_here
PORT=8000
```

### 5. Setup MongoDB

Start MongoDB service and ensure it's running on the default port (27017).

### 6. Setup Ganache

1. Open Ganache and create a new workspace
2. Configure it to run on `http://127.0.0.1:7545`
3. Note down the mnemonic phrase for MetaMask import

### 7. Compile and Deploy Smart Contracts

```bash
truffle compile
truffle migrate --reset
```

## 🚀 Running the Application

### Start the Backend API

**Windows:**
```bash
cd Database_API
start_api.bat
```

**Linux/Mac:**
```bash
cd Database_API
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

### Start the Frontend Server

In a new terminal:

```bash
node index.js
```

The application will be available at `http://localhost:8080`

### Configure MetaMask

1. Open MetaMask browser extension
2. Import account using Ganache mnemonic or private key
3. Add custom RPC network:
   - Network Name: Ganache Local
   - RPC URL: http://127.0.0.1:7545
   - Chain ID: 1337
   - Currency Symbol: ETH

## 📝 Usage

### For Voters

1. Navigate to `http://localhost:8080/src/html/login.html`
2. Register a new account or login
3. Connect your MetaMask wallet
4. View candidates and cast your vote
5. Vote is recorded on the blockchain

### For Administrators

1. Login with admin credentials
2. Access admin dashboard at `http://localhost:8080/src/html/admin.html`
3. Add/manage candidates
4. Set voting start and end times
5. Monitor voting activity and results

## 🔐 Smart Contract Functions

### Admin Functions
- `addCandidate(string name, string party)` - Add a new candidate
- `setVotingPeriod(uint256 start, uint256 end)` - Set voting timeline
- `transferAdmin(address newAdmin)` - Transfer admin rights

### Voter Functions
- `vote(uint candidateId)` - Cast a vote for a candidate
- `getCandidateDetails(uint candidateId)` - Get candidate information
- `getResults()` - View current vote counts

## 🔒 Security Features

- Admin-only access control for sensitive operations
- One vote per Ethereum address enforcement
- Voting period restrictions
- Password hashing with bcrypt
- JWT token-based authentication
- Input validation on all endpoints
- Event logging for audit trail

## 🧪 Testing

Run Truffle tests:

```bash
truffle test
```

## 📊 API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login
- `POST /api/verify-token` - Verify JWT token

### Voting
- `GET /api/candidates` - Get all candidates
- `GET /api/results` - Get voting results

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Muhammad Ali** - [GitHub](https://github.com/MuhammadAli-A)
- **Muhammad Hassan** 

## 🙏 Acknowledgments

- Truffle Suite for the excellent blockchain development framework
- FastAPI for the modern Python web framework
- OpenZeppelin for smart contract security best practices
- The Ethereum community for comprehensive documentation

## 📞 Support

For support, email: 233510@students.au.edu.pk ,
233516@students.au.edu.pk


## 🔮 Future Enhancements

- [ ] Multi-language support
- [ ] Mobile responsive design improvements
- [ ] Email verification system
- [ ] Result visualization with charts
- [ ] Export voting data as PDF
- [ ] Integration with IPFS for candidate documents
- [ ] Two-factor authentication (2FA)
- [ ] Vote delegation feature
- [ ] Smart contract upgradability

---

**⭐ If you find this project useful, please consider giving it a star on GitHub!**
