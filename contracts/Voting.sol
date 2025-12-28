
pragma solidity ^0.5.15;

contract Voting {
    struct Candidate {
        uint id;
        string name;
        string party; 
        uint voteCount;
    }

    mapping (uint => Candidate) public candidates;
    mapping (address => bool) public voters;

    
    uint public countCandidates;
    uint256 public votingEnd;
    uint256 public votingStart;
    address public admin;

    // Events for transparency and audit trail
    event CandidateAdded(uint indexed candidateId, string name, string party, address indexed addedBy, uint256 timestamp);
    event VoteCast(address indexed voter, uint indexed candidateId, uint256 timestamp);
    event VotingPeriodSet(uint256 startDate, uint256 endDate, address indexed setBy, uint256 timestamp);
    event AdminTransferred(address indexed oldAdmin, address indexed newAdmin, uint256 timestamp);

    // Admin access control modifier
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    // Constructor sets deployer as admin
    constructor() public {
        admin = msg.sender;
    }

    function addCandidate(string memory name, string memory party) public onlyAdmin returns(uint) {
               countCandidates ++;
               candidates[countCandidates] = Candidate(countCandidates, name, party, 0);
               
               emit CandidateAdded(countCandidates, name, party, msg.sender, block.timestamp);
               return countCandidates;
    }
   
    function vote(uint candidateID) public {
       // Comprehensive validation
       require(candidateID > 0 && candidateID <= countCandidates, "Invalid candidate");
       require(!voters[msg.sender], "Already voted");
       
       // Enforce voting period
       require(votingStart > 0 && votingEnd > 0, "Voting period not set");
       require(block.timestamp >= votingStart, "Voting has not started yet");
       require(block.timestamp <= votingEnd, "Voting has ended");
              
       voters[msg.sender] = true;
       candidates[candidateID].voteCount ++;
       
       emit VoteCast(msg.sender, candidateID, block.timestamp);
    }
    
    function checkVote() public view returns(bool){
        return voters[msg.sender];
    }
       
    function getCountCandidates() public view returns(uint) {
        return countCandidates;
    }

    function getCandidate(uint candidateID) public view returns (uint,string memory, string memory,uint) {
        return (candidateID,candidates[candidateID].name,candidates[candidateID].party,candidates[candidateID].voteCount);
    }

    function setDates(uint256 _startDate, uint256 _endDate) public onlyAdmin {
        require(_endDate > _startDate, "End date must be after start date");
        // Past date check disabled for testing
        // require(_startDate >= block.timestamp, "Start date cannot be in the past");
        votingEnd = _endDate;
        votingStart = _startDate;
        
        emit VotingPeriodSet(_startDate, _endDate, msg.sender, block.timestamp);
    }

    function getDates() public view returns (uint256,uint256) {
      return (votingStart,votingEnd);
    }

    // Allow admin transfer if needed
    function transferAdmin(address newAdmin) public onlyAdmin {
        require(newAdmin != address(0), "Invalid address");
        address oldAdmin = admin;
        admin = newAdmin;
        
        emit AdminTransferred(oldAdmin, newAdmin, block.timestamp);
    }

    // Get admin address
    function getAdmin() public view returns (address) {
        return admin;
    }
}
