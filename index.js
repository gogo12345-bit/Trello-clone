
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { authMiddleware, JWT_SECRET } = require("./middleware");

const {
    credentialModel,
    organizationModel,
    technologyModel,
    statusModel
} = require("./models");

const express = require("express");
const app = express();

app.use(express.json());

//step-1: design the databases: -

//usernames, passwords
//organizations
//technology
//status

//signup: -
app.post("/signup", async function(req, res) {
    try {
        const username = req.body.username;
        const password = req.body.password;

        const userExists = await credentialModel.findOne({
            username: username
        });

        if(userExists) {
            return res.status(403).json({
                msg: "user already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await credentialModel.create({
            username: username,
            password: hashedPassword
        });

        res.status(201).json({
            msg: "user registered successfully!",
            id: newUser._id
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//signin: -
app.post("/signin", async function(req, res) {
    try {
        const requestedUsername = req.body.username;
        const requestedPassword = req.body.password;

        const userExists = await credentialModel.findOne({
            username: requestedUsername
        });

        if(!userExists) {
            return res.status(403).json({
                msg: "user not registered"
            });
        }

        const passwordMatch = await bcrypt.compare(
            requestedPassword,
            userExists.password
        );

        if(!passwordMatch) {
            return res.status(403).json({
                msg: "incorrect password"
            });
        }

        //encode: -
        const token = jwt.sign({
            id: userExists._id,
            username: requestedUsername
        }, JWT_SECRET, { expiresIn: "7d" });

        res.json({
            msg: "user logged in successfully!",
            token: token
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//create organization: -
app.post("/organizations", authMiddleware, async (req, res) => {
    try {
        const adminid = req.id; //postman mein we will pass the id of the admin

        const newOrg = await organizationModel.create({
            name: req.body.name,
            description: req.body.description,
            admin: adminid,
            membersList: []
        });

        res.status(201).json({
            msg: "organization added successfully!",
            id: newOrg._id
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//add members: -
app.post("/add-members-to-organization", authMiddleware, async(req, res) => {
    try {
        const adminID = req.id;
        const organizationID = req.body.organizationID;
        const memberUsername = req.body.username;

        //check if organization exists or not: -
        const company = await organizationModel.findById(organizationID);

        if(!company || company.admin.toString() !== adminID) {
            return res.status(403).json({
                msg: "either the organization doesnt exist or the user tagged doesnt have access to this route"
            });
        }

        //extract the username and the id of member created during the signin
        const memberUser = await credentialModel.findOne({
            username: memberUsername
        });

        if(!memberUser) {
            return res.status(403).json({
                msg: "this user does not exist in our database, try signing in again!"
            });
        }

        //.includes() function checks whether the data structure has a given element or not
        //check if userid is already part of the orgnaization member: -
        //addToSet is used so that no duplicates get added to the membersList, which isn't the case for normal push

        if(company.membersList.some(member =>
            member.toString() === memberUser._id.toString()
        )) {
            return res.json({
                msg: "this user is already part of the organization!"
            });
        }

        await organizationModel.updateOne({
            _id: organizationID
        }, {
            $addToSet: {
                membersList: memberUser._id
            }
        });

        res.json({
            msg: "member added successfully!"
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//add technology: -
app.post("/technology", authMiddleware, async (req, res) => {
    try {
        //we need to add a given technology to an organization whose id is given and technology username is given
        const org_id = req.body.id;
        const username = req.query.username;

        //check if organization with this id exists or not: -
        const company = await organizationModel.findById(org_id);

        if(!company) {
            return res.status(403).json({
                msg: "company not registered"
            });
        }

        //the members of the organization can add the technology: -
        const members = company.membersList.some(
            member => member.toString() === req.id
        ) || company.admin.toString() === req.id;

        if(!members) {
            return res.status(403).json({
                msg: "the member does not exist in the given company"
            });
        }

        const newTechnology = await technologyModel.create({
            organization_id: org_id,
            technology: username
        });

        res.status(201).json({
            msg: "technology added succesfully!",
            id: newTechnology._id
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//add status: -
app.post("/status", authMiddleware, async (req, res) => {
    try {
        const org_id = req.body.organizationID;
        const tech_id = req.body.technologyID;

        const company = await organizationModel.findById(org_id);

        if(!company) {
            return res.status(404).json({
                msg: "organization not found"
            });
        }

        const isMember = company.admin.toString() === req.id ||
            company.membersList.some(member =>
                member.toString() === req.id
            );

        if(!isMember) {
            return res.status(403).json({
                msg: "you are not a member of this organization"
            });
        }

        if(tech_id) {
            const technologyExists = await technologyModel.findOne({
                _id: tech_id,
                organization_id: org_id
            });

            if(!technologyExists) {
                return res.status(404).json({
                    msg: "technology not found in this organization"
                });
            }
        }

        const newStatus = await statusModel.create({
            organization_id: org_id,
            technology_id: tech_id || undefined,
            product: req.body.product,
            status: req.body.status || "pending"
        });

        res.status(201).json({
            msg: "status added successfully!",
            id: newStatus._id
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//get organization: -
app.get("/organizations", authMiddleware, async (req, res) => {
    try {
        const adminID = req.id;
        const org_ID = req.query.organizationID; //will be passed as string in postman so wedo pasrseint

        const company = await organizationModel.findById(org_ID);

        if(!company || company.admin.toString() !== adminID) {
            return res.status(403).json({
                msg: "please get lost"
            });
        }

        //the "..." operator is used for many purposes, one of them is to copy the elements present in a data structure into another
        //we want to access the username and id of a user in a given organization

        const populatedCompany = await organizationModel.findById(org_ID)
            .populate("admin", "username")
            .populate("membersList", "username");

        res.json({
            organization: populatedCompany
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//get status: -
app.get("/status", authMiddleware, async (req, res) => {
    try {
        const organizationID = req.query.organizationID;

        const company = await organizationModel.findById(organizationID);

        if(!company) {
            return res.status(404).json({
                msg: "organization not found"
            });
        }

        const isMember = company.admin.toString() === req.id ||
            company.membersList.some(member =>
                member.toString() === req.id
            );

        if(!isMember) {
            return res.status(403).json({
                msg: "access denied"
            });
        }

        const statuses = await statusModel.find({
            organization_id: organizationID
        }).populate("technology_id");

        res.json({
            statuses: statuses
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//get members: -
app.get("/members", authMiddleware, async (req, res) => {
    try {
        const organizationID = req.query.organizationID;

        const company = await organizationModel.findById(organizationID)
            .populate("membersList", "username");

        if(!company) {
            return res.status(404).json({
                msg: "organization not found"
            });
        }

        const isMember = company.admin._id
            ? company.admin._id.toString() === req.id
            : company.admin.toString() === req.id;

        const isMemberOfOrg = isMember || company.membersList.some(member =>
            member._id.toString() === req.id
        );

        if(!isMemberOfOrg) {
            return res.status(403).json({
                msg: "access denied"
            });
        }

        res.json({
            members: company.membersList
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//delete members: -
app.delete("/members", authMiddleware, async (req, res) => {
    try {
        const adminID = req.id;
        const organizationID = req.body.organizationID;
        const memberUsername = req.body.memberUsername;

        //check if organziation exists or not: -
        const company = await organizationModel.findById(organizationID);

        if(!company || company.admin.toString() !== adminID) {
            return res.status(403).json({
                msg: "either the organization doesnt exist or the user tagged doesnt have access to this route"
            });
        }

        const member = await credentialModel.findOne({
            username: memberUsername
        });

        if(!member) {
            return res.status(403).json({
                msg: "this user does not exist in our database, try signing in again!"
            });
        }

        const updatedList = await organizationModel.updateOne({
            _id: organizationID
        }, {
            $pull: {
                membersList: member._id
            }
        });

        // const updatedList = await organizations.membersList.filter(
        //     user => user.toString() !== (member._id).toString()
        // )
        // await organizations.save();

        res.json({
            msg: "member deleted from the company"
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

//update: -
app.put("/status", authMiddleware, async (req, res) => {
    try {
        const statusID = req.body.statusID;
        const updatedStatus = req.body.status;

        const existingStatus = await statusModel.findById(statusID);

        if(!existingStatus) {
            return res.status(404).json({
                msg: "status not found"
            });
        }

        const company = await organizationModel.findById(
            existingStatus.organization_id
        );

        const isMember = company.admin.toString() === req.id ||
            company.membersList.some(member =>
                member.toString() === req.id
            );

        if(!isMember) {
            return res.status(403).json({
                msg: "access denied"
            });
        }

        const result = await statusModel.findByIdAndUpdate(
            statusID,
            { status: updatedStatus },
            { new: true, runValidators: true }
        );

        res.json({
            msg: "status updated successfully!",
            status: result
        });
    }
    catch(err) {
        res.status(500).json({ msg: "Internal server error" });
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});

module.exports = app;

