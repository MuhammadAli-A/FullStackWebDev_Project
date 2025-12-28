//import "../css/style.css"

const Web3 = require('web3');
const contract = require('@truffle/contract');

const votingArtifacts = require('../../build/contracts/Voting.json');
var VotingContract = contract(votingArtifacts)

// Helper function to parse JWT token
function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch(err) {
        return null;
    }
}

// Comprehensive error handler
async function handleBlockchainError(err, action) {
    console.error(`${action} error:`, err);
    
    let userMessage = "";
    
    if (err.code === 4001 || err.code === 'ACTION_REJECTED') {
        userMessage = "❌ Transaction rejected by user";
    } else if (err.code === -32603) {
        userMessage = "❌ Internal error. Please check your connection to the blockchain";
    } else if (err.message && err.message.includes("insufficient funds")) {
        userMessage = "❌ Insufficient ETH for transaction. Please add funds to your wallet";
    } else if (err.message && err.message.includes("gas required exceeds")) {
        userMessage = "❌ Transaction requires more gas. Please try again";
    } else if (err.message && err.message.includes("nonce too low")) {
        userMessage = "❌ Transaction conflict. Please reset your MetaMask account";
    } else if (err.message && err.message.includes("Only admin")) {
        userMessage = "❌ Only admin can perform this action";
    } else if (err.message && err.message.includes("Voting has not started")) {
        userMessage = "❌ Voting period has not started yet";
    } else if (err.message && err.message.includes("Voting has ended")) {
        userMessage = "❌ Voting period has ended";
    } else if (err.message && err.message.includes("Already voted")) {
        userMessage = "❌ This wallet has already voted";
    } else if (err.reason) {
        userMessage = `❌ ${err.reason}`;
    } else {
        userMessage = `❌ ${action} failed: ${err.message || 'Unknown error'}`;
    }
    
    if ($("#msg").length) {
        $("#msg").html(`<p style='color: red;'>${userMessage}</p>`);
    }
    alert(userMessage);
    
    return userMessage;
}

// Verify wallet is registered to voter
async function verifyWalletRegistration(account) {
    try {
        const token = localStorage.getItem('jwtTokenVoter') || localStorage.getItem('jwtTokenAdmin');
        if (!token) {
            alert("⚠️ Please log in first");
            window.location.href = '/';
            return false;
        }
        
        const decodedToken = parseJwt(token);
        if (!decodedToken) {
            alert("⚠️ Invalid session. Please log in again");
            window.location.href = '/';
            return false;
        }
        
        const voter_id = decodedToken.voter_id;
        
        const response = await fetch(
            `http://127.0.0.1:3000/verify-wallet?voter_id=${voter_id}&ethereum_address=${account}`
        );
        
        if (!response.ok) {
            const error = await response.json();
            if (error.detail && error.detail.includes("not registered")) {
                const register = confirm("⚠️ Your wallet is not registered. Would you like to register it now?");
                if (register) {
                    await registerWallet(voter_id, account);
                    return true;
                }
            } else {
                alert(`⚠️ Wallet verification failed: ${error.detail}`);
            }
            return false;
        }
        
        return true;
    } catch(err) {
        console.error("Wallet verification error:", err);
        return false;
    }
}

// Register wallet to voter
async function registerWallet(voter_id, account) {
    try {
        const token = localStorage.getItem('jwtTokenVoter') || localStorage.getItem('jwtTokenAdmin');
        
        const response = await fetch('http://127.0.0.1:3000/register-wallet', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                voter_id: voter_id,
                ethereum_address: account
            })
        });
        
        if (response.ok) {
            alert("✅ Wallet registered successfully!");
            return true;
        } else {
            const error = await response.json();
            alert(`❌ Wallet registration failed: ${error.detail}`);
            return false;
        }
    } catch(err) {
        console.error("Wallet registration error:", err);
        alert("❌ Failed to register wallet. Please try again.");
        return false;
    }
}

window.App = {
  eventStart: async function() { 
    try {
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      VotingContract.setProvider(window.ethereum)
      
      // Use the first account
      const account = accounts[0];
      VotingContract.defaults({from: account, gas: 6654755})

      // Load account data
      App.account = account;
      $("#accountAddress").html("Your Account: " + account);
      
      const instance = await VotingContract.deployed();
      const countCandidates = await instance.getCountCandidates();

      $(document).ready(function(){
        $('#addCandidate').click(async function() {
          const button = $(this);
          const originalText = button.val();
          button.prop('disabled', true);
          button.val('Adding candidate...');
          
          try {
            var nameCandidate = $('#name').val().trim();
            var partyCandidate = $('#party').val().trim();
            
            // ✅ COMPREHENSIVE VALIDATION
            if (!nameCandidate || nameCandidate.length < 2) {
                alert("❌ Candidate name must be at least 2 characters");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            if (nameCandidate.length > 50) {
                alert("❌ Candidate name too long (max 50 characters)");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            if (!partyCandidate || partyCandidate.length < 2) {
                alert("❌ Party name must be at least 2 characters");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            if (partyCandidate.length > 50) {
                alert("❌ Party name too long (max 50 characters)");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            const validNameRegex = /^[a-zA-Z\s\-\.]+$/;
            if (!validNameRegex.test(nameCandidate)) {
                alert("❌ Candidate name contains invalid characters. Use only letters, spaces, hyphens, and periods.");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            if (!validNameRegex.test(partyCandidate)) {
                alert("❌ Party name contains invalid characters. Use only letters, spaces, hyphens, and periods.");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            // Check for duplicates
            for (let i = 1; i <= countCandidates; i++) {
                const candidate = await instance.getCandidate(i);
                if (candidate[1].toLowerCase() === nameCandidate.toLowerCase()) {
                    alert("❌ A candidate with this name already exists!");
                    button.prop('disabled', false);
                    button.val(originalText);
                    return;
                }
            }
            
            // Add to blockchain (decentralized storage)
            await instance.addCandidate(nameCandidate, partyCandidate, {from: account});
            
            alert("✅ Candidate added successfully!");
            window.location.reload();
          } catch(err) {
            await handleBlockchainError(err, "Adding candidate");
            button.prop('disabled', false);
            button.val(originalText);
          }
        });   
        
        $('#addDate').click(async function(){
          const button = $(this);
          const originalText = button.val();
          button.prop('disabled', true);
          button.val('Setting dates...');
          
          try {
            const startDateInput = document.getElementById("startDate").value;
            const endDateInput = document.getElementById("endDate").value;
            
            // ✅ COMPREHENSIVE VALIDATION
            if (!startDateInput || !endDateInput) {
                alert("❌ Please select both start and end dates");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            const startDate = Date.parse(startDateInput) / 1000;
            const endDate = Date.parse(endDateInput) / 1000;
            const now = Math.floor(Date.now() / 1000);
            
            // Past date check disabled for testing purposes
            // if (startDate < now) {
            //     alert("❌ Start date cannot be in the past");
            //     button.prop('disabled', false);
            //     button.val(originalText);
            //     return;
            // }
            
            if (endDate <= startDate) {
                alert("❌ End date must be after start date");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            const duration = endDate - startDate;
            const maxDuration = 365 * 24 * 60 * 60; // 1 year
            if (duration > maxDuration) {
                alert("❌ Voting period cannot exceed 1 year");
                button.prop('disabled', false);
                button.val(originalText);
                return;
            }
            
            await instance.setDates(startDate, endDate, {from: account});
            alert("✅ Voting dates set successfully!");
            window.location.reload();
          } catch(err) {
            await handleBlockchainError(err, "Setting dates");
            button.prop('disabled', false);
            button.val(originalText);
          }
        });     
      });

      // Get dates and check voting period
      try {
        const result = await instance.getDates();
        const startDate = new Date(result[0]*1000);
        const endDate = new Date(result[1]*1000);
        const now = new Date();
        
        if (result[0] > 0) {
          $("#dates").text(startDate.toDateString() + " - " + endDate.toDateString());
        }
        
        // ✅ CHECK VOTING PERIOD AND DISPLAY STATUS
        let canVote = false;
        let statusMessage = "";
        
        if (result[0] == 0 || result[1] == 0) {
            statusMessage = "⚠️ Voting period has not been set yet";
        } else if (now < startDate) {
            const timeUntilStart = startDate - now;
            const hoursUntil = Math.floor(timeUntilStart / (1000 * 60 * 60));
            const daysUntil = Math.floor(hoursUntil / 24);
            statusMessage = `⏳ Voting starts on ${startDate.toLocaleString()}`;
            if (daysUntil > 0) {
                statusMessage += ` (in ${daysUntil} days)`;
            } else if (hoursUntil > 0) {
                statusMessage += ` (in ${hoursUntil} hours)`;
            } else {
                statusMessage += ` (soon)`;
            }
        } else if (now > endDate) {
            statusMessage = `🔒 Voting ended on ${endDate.toLocaleString()}`;
        } else {
            const timeUntilEnd = endDate - now;
            const hoursRemaining = Math.floor(timeUntilEnd / (1000 * 60 * 60));
            const daysRemaining = Math.floor(hoursRemaining / 24);
            statusMessage = `✅ Voting is open until ${endDate.toLocaleString()}`;
            if (daysRemaining > 0) {
                statusMessage += ` (${daysRemaining} days remaining)`;
            } else if (hoursRemaining > 0) {
                statusMessage += ` (${hoursRemaining} hours remaining)`;
            }
            canVote = true;
        }
        
        if ($("#votingStatus").length) {
            $("#votingStatus").html(`<p><strong>${statusMessage}</strong></p>`);
        }
        
        // Check if already voted
        const voted = await instance.checkVote({from: account});
        
        if (voted) {
            $("#voteButton").attr("disabled", true);
            $("#msg").html("<p style='color: orange;'>✓ You have already voted</p>");
        } else if (!canVote) {
            $("#voteButton").attr("disabled", true);
            if ($("#msg").length) {
                $("#msg").html(`<p style='color: gray;'>${statusMessage}</p>`);
            }
        } else {
            $("#voteButton").attr("disabled", false);
            if ($("#msg").length) {
                $("#msg").html("<p style='color: green;'>✅ You can vote now!</p>");
            }
        }
        
      } catch(err) { 
        console.error("ERROR getting dates:", err.message)
      }
      
      // Load candidates
      for (var i = 0; i < countCandidates; i++ ){
        const data = await instance.getCandidate(i+1);
        var id = data[0];
        var name = data[1];
        var party = data[2];
        var voteCount = data[3];
        var viewCandidates = `<tr><td> <input class="form-check-input" type="radio" name="candidate" value="${id}" id=${id}>` + name + "</td><td>" + party + "</td><td>" + voteCount + "</td></tr>"
        $("#boxCandidate").append(viewCandidates)
      }
      
      window.countCandidates = countCandidates;

    } catch(err) { 
      console.error("Error: " + err.message)
      alert("❌ Error: " + err.message + "\n\nMake sure MetaMask is connected!");
    }
  },

  vote: async function() {    
    try {
      var candidateID = $("input[name='candidate']:checked").val();
      if (!candidateID) {
        $("#msg").html("<p style='color: orange;'>⚠️ Please select a candidate first.</p>")
        alert("⚠️ Please select a candidate to vote for");
        return
      }
      
      const instance = await VotingContract.deployed();
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const account = accounts[0];
      
      // ✅ VERIFY WALLET REGISTRATION
      if (!await verifyWalletRegistration(account)) {
        return;
      }
      
      // Disable button during voting
      $("#voteButton").attr("disabled", true);
      $("#msg").html("<p style='color: blue;'>⏳ Processing your vote...</p>");
      
      // Check if already voted
      const alreadyVoted = await instance.checkVote({from: account});
      
      if (alreadyVoted) {
        alert("❌ This account has already voted!");
        $("#msg").html("<p style='color: red;'>❌ This account has already voted!</p>");
        return;
      }
      
      // Check candidate count
      const candidateCount = await instance.getCountCandidates();
      
      if (parseInt(candidateID) > candidateCount || parseInt(candidateID) < 1) {
        alert("❌ Invalid candidate selection!");
        $("#voteButton").attr("disabled", false);
        $("#msg").html("<p style='color: red;'>❌ Invalid candidate!</p>");
        return;
      }
      
      // Vote stored on blockchain (decentralized and immutable)
      const result = await instance.vote(parseInt(candidateID), {
        from: account, 
        gas: 500000,
        gasPrice: '20000000000'
      });
      
      $("#msg").html("<p style='color: green;'>✅ Vote recorded successfully on blockchain!</p>");
      alert("✅ Your vote has been recorded successfully!");
      
      // Wait for transaction to be mined
      setTimeout(function() {
        window.location.reload(1);
      }, 2000);
      
    } catch(err) { 
      $("#voteButton").attr("disabled", false);
      await handleBlockchainError(err, "Voting");
    }
  }
}

window.addEventListener("load", function() {
  if (typeof web3 !== "undefined") {
    console.warn("Using web3 detected from external source like Metamask")
    window.eth = new Web3(window.ethereum)
  } else {
    console.warn("No web3 detected. Falling back to http://localhost:9545. You should remove this fallback when you deploy live, as it's inherently insecure. Consider switching to Metamask for deployment. More info here: http://truffleframework.com/tutorials/truffle-and-metamask")
    window.eth = new Web3(new Web3.providers.HttpProvider("http://127.0.0.1:9545"))
  }
  window.App.eventStart()
})

