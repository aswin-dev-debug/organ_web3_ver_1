// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract LifeLinkRegistry {
    
    struct Donor {
        string name;
        uint256 dateOfBirth;
        string bloodGroup;
        string[] organs;
        bool isActive;
        uint256 registrationDate;
        string consentHash; // IPFS hash of consent document
    }
    
    struct Recipient {
        string name;
        uint256 dateOfBirth;
        string bloodGroup;
        string organNeeded;
        uint256 urgencyLevel; // 1-5 scale
        bool isActive;
        uint256 registrationDate;
    }
    
    mapping(address => Donor) public donors;
    mapping(address => Recipient) public recipients;
    mapping(address => bool) public registeredDonors;
    mapping(address => bool) public registeredRecipients;
    
    event DonorRegistered(address indexed donorAddress, string name, uint256 timestamp);
    event RecipientRegistered(address indexed recipientAddress, string name, uint256 timestamp);
    event ConsentUpdated(address indexed donorAddress, string consentHash, uint256 timestamp);
    event OrganMatchLogged(address indexed recipient, address indexed donor, string organ, uint256 timestamp);
    
    modifier onlyRegisteredDonor() {
        require(registeredDonors[msg.sender], "Not a registered donor");
        _;
    }
    
    modifier onlyRegisteredRecipient() {
        require(registeredRecipients[msg.sender], "Not a registered recipient");
        _;
    }
    
    function registerDonor(
        string memory _name,
        uint256 _dateOfBirth,
        string memory _bloodGroup,
        string[] memory _organs,
        string memory _consentHash
    ) public {
        require(!registeredDonors[msg.sender], "Already registered as donor");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(_dateOfBirth > 0, "Invalid date of birth");
        
        donors[msg.sender] = Donor({
            name: _name,
            dateOfBirth: _dateOfBirth,
            bloodGroup: _bloodGroup,
            organs: _organs,
            isActive: true,
            registrationDate: block.timestamp,
            consentHash: _consentHash
        });
        
        registeredDonors[msg.sender] = true;
        
        emit DonorRegistered(msg.sender, _name, block.timestamp);
    }
    
    function registerRecipient(
        string memory _name,
        uint256 _dateOfBirth,
        string memory _bloodGroup,
        string memory _organNeeded,
        uint256 _urgencyLevel
    ) public {
        require(!registeredRecipients[msg.sender], "Already registered as recipient");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(_dateOfBirth > 0, "Invalid date of birth");
        require(_urgencyLevel >= 1 && _urgencyLevel <= 5, "Urgency level must be 1-5");
        
        recipients[msg.sender] = Recipient({
            name: _name,
            dateOfBirth: _dateOfBirth,
            bloodGroup: _bloodGroup,
            organNeeded: _organNeeded,
            urgencyLevel: _urgencyLevel,
            isActive: true,
            registrationDate: block.timestamp
        });
        
        registeredRecipients[msg.sender] = true;
        
        emit RecipientRegistered(msg.sender, _name, block.timestamp);
    }
    
    function updateConsent(string memory _newConsentHash) public onlyRegisteredDonor {
        require(bytes(_newConsentHash).length > 0, "Consent hash cannot be empty");
        
        donors[msg.sender].consentHash = _newConsentHash;
        
        emit ConsentUpdated(msg.sender, _newConsentHash, block.timestamp);
    }
    
    function deactivateDonor() public onlyRegisteredDonor {
        donors[msg.sender].isActive = false;
    }
    
    function deactivateRecipient() public onlyRegisteredRecipient {
        recipients[msg.sender].isActive = false;
    }
    
    function getDonor(address _donorAddress) public view returns (
        string memory name,
        uint256 dateOfBirth,
        string memory bloodGroup,
        bool isActive,
        uint256 registrationDate
    ) {
        require(registeredDonors[_donorAddress], "Donor not found");
        Donor memory donor = donors[_donorAddress];
        return (
            donor.name,
            donor.dateOfBirth,
            donor.bloodGroup,
            donor.isActive,
            donor.registrationDate
        );
    }
    
    function getRecipient(address _recipientAddress) public view returns (
        string memory name,
        uint256 dateOfBirth,
        string memory bloodGroup,
        string memory organNeeded,
        uint256 urgencyLevel,
        bool isActive,
        uint256 registrationDate
    ) {
        require(registeredRecipients[_recipientAddress], "Recipient not found");
        Recipient memory recipient = recipients[_recipientAddress];
        return (
            recipient.name,
            recipient.dateOfBirth,
            recipient.bloodGroup,
            recipient.organNeeded,
            recipient.urgencyLevel,
            recipient.isActive,
            recipient.registrationDate
        );
    }
    
    function isRegisteredDonor(address _address) public view returns (bool) {
        return registeredDonors[_address];
    }
    
    function isRegisteredRecipient(address _address) public view returns (bool) {
        return registeredRecipients[_address];
    }

    function logOrganMatch(address recipient, address donor, string memory organ) external {
        require(registeredRecipients[recipient], "Recipient not found");
        require(registeredDonors[donor], "Donor not found");
        emit OrganMatchLogged(recipient, donor, organ, block.timestamp);
    }
} 