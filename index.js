//step-1: design the databases: -

//usernames, passwords
//organizations
//technology
//status
let users_id = 0;
let organizationID = 0;
let technologyID = 0;
let statusID = 0;
const jwt = require("jsonwebtoken");
const { authMiddleware } = require("./middleware");
const {credentialModel, organizationModel} = require("./models");

const organizations = [{
    id: organizationID++,
    name: "jacckey",
    description: "The founder of kung fu academy",
    admin: 1,
    membersList: [1, 2]
},{
    id: organizationID++,
    name: "chan",
    description: "The founder of mma school",
    admin: 2,
    members: [1, 2]
}]

const technology = [{
    organization_id: 1,
    technology: "black theme frontend",
    id: technologyID++
}]

const status = [{
    id: 1,
    product: "water bottle",
    status: "pending",
    tech_id: statusID++
},{
    id: 2,
    product: "tiffin",
    status: "delivered",
    organizationid: organizationID++
}]
const express = require("express");
const app = express();

//Read: -
app.post("/signup", async function(req, res){
    const username = req.body.username;
    const password = req.body.password;
    const userExists = credentialModel.findOne(user => user.username === username && user.password === password);;
    if(userExists){
        return res.status(403).json({
            msg: "user already exists"
        })
    }
    const newUser = await credentialModel.create({
        id: userExists._id,
        username: username,
        password: password
    })
})

app.post("/signin", function(req, res){
    const requestedUsername = req.body.username;
    const requestedPassword = req.body.password;
    const userExists = credentialModel.findOne(user => user.username === requestedUsername && user.password === requestedPassword);;
    if(!userExists){
        return res.status(403).json({
            msg: "user not registered"
        })
    }
    //encode: -
    const token = jwt.sign({
        id: userExists._id,
        username: requestedUsername
    }, "secret12436t2849")
    res.json({
        msg: "user logged in successfully!"
    })
})

app.post("/organizations", authMiddleware, async (req, res) =>{
    const adminid = req.id; //postman mein we will pass the id of the admin
    const newOrg = await organizationModel.create({
        name: req.body.name,
        description: req.body.description,
        admin: req.id,
        membersList: []
    })
    res.json({
        msg: "organization added successfully!",
        id: req.newOrg._id
    })
})

app.post("add-members-to-organization", authMiddleware, async(req, res) => {
    const adminID = req.userId;
    const organizationID = parseInt(req.body.organizationID);
    const memberUsername = parseInt(req.body.username);
    //check if organization exists or not: -
    const company = await organizationModel.findOne(org => org._id === organizationID);

    if(!company || company.admin != adminID){
        return res.status(411).json({
            msg: "either the organization doesnt exist or the user tagged doesnt have access to this route"
        })
    }
    //extract the username and the id of member created during the signin
    const memberUser = credentialModel.findOne(user => user.username === memberUsername);
    if(!memberUser){
        return res.status(403).json({
            msg: "this user does not exist in our database, try signing in again!"
        })
    }

    //.includes() function checks whether the data structure has a given element or not
    //check if userid is already part of the orgnaization member: -
    //addToSet is used so that no duplicates get added to the membersList, which isn't the case for normal push
    if(company.membersList.includes(memberUser.id)){
        return res.json({
            msg: "this user is already part of the organization!"
        })
    }
    // company.membersList.push(member.id);
    await company.membersList.updateOne({
        _id: organizationID
    },{
        $addToSet: {
            id: memberUser._id
        }
    })
})

app.post("/technology", authMiddleware, (req, res) => {
    //we need to add a given technology to an organization whose id is given and technology username is given
    const org_id = req.body.id;
    const username = req.query.username;
    //check if organization with this id exists or not: -
    const company = organizations.find(u => u.id === org_id);
    if(!company){
        return res.status(403).json({
            msg: "company not registered"
        })
    }
    //the members of the organization can add the technology: -
    const members = company.membersList.includes(member => member === req.id)
    if(!members){
        return res.json({
            msg: "the member does not exist in the given company"
        })
    }
    technology.push({
        organization_id: org_id,
        technology: username,
        id: technologyID++
    })
    res.send({
        msg: "technology added succesfully!"
    })
})

app.post("/status", (req, res) => {
    
})

app.get("/organizations", authMiddleware, (req, res) => {
    const adminID = req.id;
    const org_ID = req.query.organizationID; //will be passed as string in postman so wedo pasrseint
    
    const company = organizations.findOne(user => user.id === org_ID)
    if(!company || company.admin !== adminID){
        return res.status(403).json({
            msg: "please get lost"
        })
    }
    //the "..." operator is used for many purposes, one of them is to copy the elements present in a data structure into another
    //we want to access the username and id of a user in a given organization
    res.json({
        organization: company
    })
})

app.get("/status", authMiddleware, (req, res) => {

})

app.get("/members", authMiddleware, (req, res) => {

})

app.delete("/members", async (req, res) => {
    const adminID = req.userId;
    const organizationID = req.body.organizationID;
    const memberUsername = req.body.memberUsername;
    //check if organziation exists or not: -
    const company = await organizationModel.findOne(org => org._id === organizationID);

    if(!company || company.admin != adminID){
        return res.status(411).json({
            msg: "either the organization doesnt exist or the user tagged doesnt have access to this route"
        })
    }
    const member = await credentialModel.findOne(user => user.username === memberUsername);
    if(!member){
        return res.status(403).json({
            msg: "this user does not exist in our database, try signing in again!"
        })
    }
    const updatedList = await organizationModel.updateOne({
        _id: organizationID
    }, {
        $pullAll: {
            _id: member._id
        }
    })
    // const updatedList = await organizations.membersList.filter(
    //     user => user.toString() !== (member._id).toString()
    // )
    // await organizations.save();
    res.json({
        msg: "member deleted from the company"
    })
})

//update: -
app.put("/status", (req, res) => {

})

module.exports = {credentials, organizations, technology, status};
app.listen(3000);
